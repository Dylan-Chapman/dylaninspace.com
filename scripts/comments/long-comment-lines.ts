/** Finds the lines of wrapped comments that run wider than Prettier wraps code. */

/** Prettier's line width, which it keeps code within but never comments. */
export const COMMENT_WIDTH = 80;

const LINE_COMMENT = /^\s*\/\//;
const BLOCK_START = /^\s*\{?\/\*/;
const BLOCK_END_ALONE = /^\s*\*\/\}?\s*$/;
const BLOCK_END = /\s*\*\/\}?\s*$/;
const URL = /https?:\/\//;

/**
 * The numbers, counted from 1, of the lines wider than `width` in comments
 * that take more than one line: a run of `//` lines, or a block comment that
 * starts its line with `/*`, `/**` or `{/*` and closes on a later one.
 *
 * A comment kept to one line may run longer, since splitting it would only
 * leave a word or two on a line of their own. For the same reason a comment's
 * last line may run one word past, and any line with a URL may run longer,
 * since a URL can't be broken.
 */
export function longCommentLines(text: string, width = COMMENT_WIDTH) {
  const lines = text.split(/\r?\n/);
  const isLineComment = (i: number) => LINE_COMMENT.test(lines[i] ?? "");
  const long: number[] = [];
  let inBlock = false;
  lines.forEach((line, i) => {
    let wrapped = false;
    let last = false;
    if (inBlock || BLOCK_START.test(line)) {
      const closes = line.includes("*/");
      wrapped = inBlock || !closes;
      last = closes || BLOCK_END_ALONE.test(lines[i + 1] ?? "");
      inBlock = !closes;
    } else if (isLineComment(i)) {
      wrapped = isLineComment(i - 1) || isLineComment(i + 1);
      last = !isLineComment(i + 1);
    }
    if (!wrapped || line.length <= width || URL.test(line)) return;
    if (last && onlyLastWordPast(line, width)) return;
    long.push(i + 1);
  });
  return long;
}

/** Whether a line fits within `width` once its last word and the comment's close move off it. */
function onlyLastWordPast(line: string, width: number) {
  const words = line.replace(BLOCK_END, "");
  return !/\s/.test(words.slice(words.lastIndexOf(" ", width) + 1));
}
