// Run with the lint: fail on a line of a wrapped comment that is wider than
// Prettier wraps code, since Prettier never rewraps comments.
import fs from "node:fs";
import {
  COMMENT_WIDTH,
  longCommentLines,
} from "./comments/long-comment-lines.ts";
import { fail } from "./shared/fail.ts";

const files = fs.globSync([
  "*.{ts,js,mjs}",
  "src/**/*.{ts,js,mjs,astro,css}",
  "scripts/**/*.{ts,js,mjs}",
]);

const long = files.flatMap((file) =>
  longCommentLines(fs.readFileSync(file, "utf8")).map(
    (line) => `  ${file.replaceAll("\\", "/")}:${line}`,
  ),
);

if (long.length > 0)
  fail(
    `These lines of wrapped comments are wider than ${COMMENT_WIDTH} characters. ` +
      "Prettier never rewraps comments, so wrap them by hand:\n" +
      long.join("\n"),
  );
