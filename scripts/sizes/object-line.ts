/** Adding an object's Sharpless name to the Object line of an entry's observation log. */
import { sharplessName } from "../../src/utils/object-size.ts";

/** Whether a line already names the cloud, in any of the ways people write it. */
const namesCloud = (line: string, number: number) =>
  new RegExp(`\\b(Sh\\s*2|Sharpless)\\s*[-–]?\\s*${number}\\b`, "i").test(line);

/**
 * The entry's file with the Sharpless name added to the end of its log's
 * Object line, or undefined when the log has no Object line. A line that
 * already names the cloud is left as it is.
 */
export function withSharplessName(
  mdx: string,
  number: number,
): string | undefined {
  const frontmatter = mdx.match(/^---\r?\n[\s\S]*?\r?\n---/)?.[0];
  const objectLine = frontmatter?.match(
    /^([ \t]+Object:[ \t]*)(["']?)([^\r\n]*?)\2[ \t]*$/m,
  );
  if (!frontmatter || !objectLine) return undefined;
  const [line, key, quote, names] = objectLine;
  if (namesCloud(names, number)) return mdx;
  const added = `${key}${quote}${names} · ${sharplessName(number)}${quote}`;
  return mdx.replace(frontmatter, frontmatter.replace(line, added));
}
