import { describe, expect, it } from "vitest";
import { kindLabel, knownKind } from "./kinds";

describe("a kind of star SIMBAD lists", () => {
  it("is called possible when SIMBAD isn't sure of it", () => {
    expect(kindLabel("C*")).toBe("a carbon star");
    expect(kindLabel("C*?")).toBe("possibly a carbon star");
  });

  it("is explained only when SIMBAD is sure of it", () => {
    expect(knownKind("C*")?.means).toContain("carbon");
    for (const code of ["C*?", "WD?", "EB?"])
      expect(knownKind(code)).toBeUndefined();
  });

  it("isn't mentioned for a plain star or a kind the panel has no words for", () => {
    for (const code of ["*", "??", undefined])
      expect(kindLabel(code)).toBeUndefined();
  });
});
