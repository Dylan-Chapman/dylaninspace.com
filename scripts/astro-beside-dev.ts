/**
 * Runs an Astro command, such as `check` or `build --mode samples`. While
 * this project's dev server is running, it runs in a copy of the project
 * instead: Astro writes the entries it finds into .astro/, which the dev
 * server reads, so a build in another mode would replace the entries the dev
 * server shows. The built site still goes to the project's own dist/ or
 * dist-samples/.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { withOutDirIn } from "./astro/out-dir.ts";

const project = process.cwd();
const copy = path.join(project, "node_modules/.cache/astro-beside-dev");
const LINKED = ["node_modules", "fetched"];
const args = process.argv.slice(2);

const inCopy = devServerIsRunning();
if (inCopy) {
  updateCopy();
  console.log(
    `The dev server is running, so Astro runs in a copy of the project, in ${copy}.`,
  );
}
const astro = path.join(project, "node_modules/astro/bin/astro.mjs");
const { status } = spawnSync(
  process.execPath,
  [astro, ...(inCopy ? withOutDirIn(args, project) : args)],
  { cwd: inCopy ? copy : project, stdio: "inherit" },
);
process.exit(status ?? 1);

/** Whether the dev server that wrote .astro/dev.json is still running. */
function devServerIsRunning() {
  try {
    const devServer = path.join(project, ".astro/dev.json");
    const { pid } = JSON.parse(fs.readFileSync(devServer, "utf8"));
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Signal 0 only checks the process; EPERM means it exists but isn't ours.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * Makes the copy match the project's files as they are now, edits included,
 * copying only the files that changed since the last run. Git lists the
 * files, so the copy leaves out what .gitignore does, and it shares the
 * project's installed packages and fetched data through links.
 */
function updateCopy() {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: project, encoding: "utf8" },
  )
    .split("\0")
    .filter((file) => file && fs.existsSync(path.join(project, file)));
  for (const file of files) copyIfChanged(file);

  const kept = new Set(files);
  for (const file of filesIn(copy)) {
    if (!kept.has(file)) fs.rmSync(path.join(copy, file));
  }

  for (const folder of LINKED) {
    const original = path.join(project, folder);
    const link = path.join(copy, folder);
    fs.mkdirSync(original, { recursive: true });
    if (!fs.existsSync(link)) fs.symlinkSync(original, link, "junction");
  }
}

function copyIfChanged(file: string) {
  const from = path.join(project, file);
  const to = path.join(copy, file);
  const source = fs.statSync(from);
  const copied = fs.statSync(to, { throwIfNoEntry: false });
  if (copied?.size === source.size && copied.mtimeMs === source.mtimeMs) return;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  fs.utimesSync(to, source.atime, source.mtime);
}

/** The copy's files as paths like git's, leaving out .astro/ and the linked folders. */
function filesIn(folder: string, under = ""): string[] {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = under ? `${under}/${entry.name}` : entry.name;
    if (!under && [".astro", ...LINKED].includes(entry.name)) return [];
    return entry.isDirectory()
      ? filesIn(path.join(folder, entry.name), file)
      : [file];
  });
}
