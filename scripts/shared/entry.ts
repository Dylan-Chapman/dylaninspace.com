/** Reading the entry a script is run on, from the folder given after the command. */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { fail } from "./fail.ts";

/**
 * The entry's folder, its index.mdx and that file's frontmatter, and whether
 * the script was asked to `--refresh`: to ask the archives again instead of
 * using their saved answers.
 */
export function entryFromArguments(command: string) {
  const args = process.argv.slice(2);
  const folder =
    args.find((arg) => !arg.startsWith("--")) ??
    fail(
      `Give the entry's folder, such as npm run ${command} -- src/content/images/the-rosette-nebula`,
    );
  return { ...readEntry(folder), refresh: args.includes("--refresh") };
}

/** The entry's folder, its index.mdx and that file's frontmatter. */
export function readEntry(folder: string) {
  const file = path.join(folder, "index.mdx");
  if (!fs.existsSync(file)) fail(`There's no index.mdx in ${folder}.`);
  const frontmatter =
    parse(
      fs.readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ??
        "",
    ) ?? {};
  return { folder, file, frontmatter };
}
