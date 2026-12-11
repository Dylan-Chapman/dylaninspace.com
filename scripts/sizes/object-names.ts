/** Adding an object's Sharpless name to the catalog names in an entry's frontmatter. */
import { sharplessName } from "../../src/utils/object-size.ts";

/** Whether the names already include the cloud, in any of the ways people write it. */
const namesCloud = (names: string, number: number) =>
  new RegExp(`\\b(Sh\\s*2|Sharpless)\\s*[-–]?\\s*${number}\\b`, "i").test(
    names,
  );

/**
 * The entry's file with the Sharpless name added to the end of `names:`
 * under `object:` in its frontmatter, or undefined when there's no such
 * line. Names that already include the cloud are left as they are.
 */
export function withSharplessName(
  mdx: string,
  number: number,
): string | undefined {
  const frontmatter = mdx.match(/^---\r?\n[\s\S]*?\r?\n---/)?.[0];
  const object = frontmatter?.match(
    /^object:[ \t]*\r?\n(?:[ \t]+[^\r\n]*\r?\n?)+/m,
  )?.[0];
  const namesLine = object?.match(
    /^([ \t]+names:[ \t]*)(["']?)([^\r\n]*?)\2[ \t]*$/m,
  );
  if (!frontmatter || !object || !namesLine) return undefined;
  const [line, key, quote, names] = namesLine;
  if (namesCloud(names, number)) return mdx;
  const added = `${key}${quote}${names} · ${sharplessName(number)}${quote}`;
  return mdx.replace(
    frontmatter,
    frontmatter.replace(object, object.replace(line, added)),
  );
}
