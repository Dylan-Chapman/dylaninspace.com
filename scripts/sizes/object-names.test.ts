import { describe, expect, it } from "vitest";
import { withSharplessName } from "./object-names";

const entry = (names: string) =>
  `---\ntitle: The Rosette Nebula\nobject:\n  type: Emission nebula\n  names: ${names}\nlog:\n  names: in the log stay as they are\n---\n\nnames: in the text stay as they are.\n`;

describe("adding the Sharpless name to the object's names", () => {
  it("adds it at the end of the names", () => {
    expect(withSharplessName(entry("NGC 2237 · Caldwell 49"), 275)).toBe(
      entry("NGC 2237 · Caldwell 49 · Sh2-275"),
    );
  });

  it.each(["Sh2-275", "Sh 2-275", "SH2 275", "Sharpless 275"])(
    "leaves names that already include %s",
    (name) => {
      const mdx = entry(`NGC 2237 · ${name}`);
      expect(withSharplessName(mdx, 275)).toBe(mdx);
    },
  );

  it("doesn't take another cloud's number for this one", () => {
    expect(withSharplessName(entry("Sh2-2750"), 275)).toBe(
      entry("Sh2-2750 · Sh2-275"),
    );
  });

  it("adds it inside quotes", () => {
    expect(withSharplessName(entry('"NGC 1499"'), 220)).toBe(
      entry('"NGC 1499 · Sh2-220"'),
    );
  });

  it("keeps Windows line endings", () => {
    const crlf = (mdx: string) => mdx.replaceAll("\n", "\r\n");
    expect(withSharplessName(crlf(entry("NGC 1499")), 220)).toBe(
      crlf(entry("NGC 1499 · Sh2-220")),
    );
  });

  it("finds nothing to change without names under object", () => {
    expect(withSharplessName("---\ntitle: M 101\n---\n", 275)).toBeUndefined();
    expect(
      withSharplessName("---\nobject:\n  type: Emission nebula\n---\n", 275),
    ).toBeUndefined();
  });
});
