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
export function entryFromArguments(
  command: string,
  example = "images/the-rosette-nebula",
) {
  const args = process.argv.slice(2);
  const folder =
    args.find((arg) => !arg.startsWith("--")) ??
    fail(
      `Give the entry's folder, such as npm run ${command} -- src/content/${example}`,
    );
  const file = path.join(folder, "index.mdx");
  const frontmatter =
    parse(
      fs.readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ??
        "",
    ) ?? {};
  return { folder, file, frontmatter, refresh: args.includes("--refresh") };
}
