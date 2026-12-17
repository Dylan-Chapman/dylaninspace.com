import { describe, expect, it } from "vitest";
import { longCommentLines } from "./long-comment-lines.ts";

const words = (length: number) => "word ".repeat(length).slice(0, length);

describe("lines of wrapped comments wider than Prettier wraps code", () => {
  it("finds a line of a wrapped comment past the width, but not one at it", () => {
    const text = [`// ${words(78)}`, `// ${words(77)}`].join("\n");
    expect(longCommentLines(text)).toEqual([1]);
  });

  it("counts the indent", () => {
    const text = ["{", `    // ${words(75)}`, `    // ${words(10)}`, "}"];
    expect(longCommentLines(text.join("\n"))).toEqual([2]);
  });

  it("finds every line of a block comment, with or without a star", () => {
    const text = [
      "/*",
      ` * ${words(78)}`,
      `   ${words(78)}`,
      ` ${words(70)} three more words */`,
      `const after = "${words(80)}";`,
    ].join("\n");
    expect(longCommentLines(text)).toEqual([2, 3, 4]);
  });

  it("lets a comment's last line run one word past, rather than leave the word alone", () => {
    const lastLines = [
      [`// ${words(70)}`, `// ${words(74)} otherwise.`],
      ["/**", ` * ${words(70)}`, ` * ${words(74)} otherwise.`, " */"],
      [`/* ${words(70)}`, `   ${words(74)} outlined. */`],
      [`{/* ${words(70)}`, `  ${words(74)} there. */}`],
    ];
    const text = lastLines.map((lines) => lines.join("\n"));
    expect(longCommentLines(text.join("\nconst x = 1;\n"))).toEqual([]);
  });

  it("finds a comment's last line when more than one word runs past", () => {
    const text = [`// ${words(70)}`, `// ${words(74)} the slot.`].join("\n");
    expect(longCommentLines(text)).toEqual([2]);
  });

  it("finds a line in the middle of a comment even one word past", () => {
    const text = [`// ${words(74)} otherwise.`, `// ${words(10)}`].join("\n");
    expect(longCommentLines(text)).toEqual([1]);
  });

  it("finds the opening line of a block comment that goes on", () => {
    const text = [`{/* ${words(80)}`, `   ${words(10)} */}`].join("\n");
    expect(longCommentLines(text)).toEqual([1]);
  });

  it("leaves a comment kept to one line however long", () => {
    const oneLiners = [
      `// ${words(120)}`,
      `/* ${words(120)} */`,
      `/** ${words(120)} */`,
      `  {/* ${words(120)} */}`,
    ];
    expect(longCommentLines(oneLiners.join("\nconst x = 1;\n"))).toEqual([]);
  });

  it("leaves a line with a URL, which can't be broken", () => {
    const text = [`// See https://example.com/${words(80)}`, "// for more."];
    expect(longCommentLines(text.join("\n"))).toEqual([]);
  });

  it("leaves code and a comment after code to Prettier", () => {
    const text = [
      `const long = "${words(80)}";`,
      `call(); // ${words(80)}`,
      `call(); // ${words(80)}`,
    ].join("\n");
    expect(longCommentLines(text)).toEqual([]);
  });

  it("reads files with Windows line endings the same", () => {
    const text = [`// ${words(78)}`, `// ${words(77)}`].join("\r\n");
    expect(longCommentLines(text)).toEqual([1]);
  });
});
