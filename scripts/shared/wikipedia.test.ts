/** Which catalog matches identify one Wikipedia article. */
import { describe, expect, it } from "vitest";
import { articleLookup } from "./wikipedia.ts";

const match = (id: string, title: string) => ({
  id: { value: id },
  title: { value: title },
});
describe("Wikipedia articles", () => {
  const article = articleLookup([
    match("* f01 Ori", "69 Orionis"),
    match("3346050969815830784", "69 Orionis"),
    match("NGC 5474", "NGC 5474"),
  ]);
  it("accepts padding in a catalog number but keeps SIMBAD's prefix", () => {
    expect(article("NGC  5474")).toBe("NGC 5474");
    expect(article("f01 Ori")).toBeUndefined();
  });
  it("keeps Gaia numbers exact even when they differ by one", () => {
    expect(article("3346050969815830784")).toBe("69 Orionis");
    expect(article("3346050969815830785")).toBeUndefined();
  });
  it("uses a single match or several that agree", () => {
    expect(article("unknown", "* f01 Ori")).toBe("69 Orionis");
    expect(article("3346050969815830784", "* f01 Ori")).toBe("69 Orionis");
  });
  it("leaves out the link when identifiers disagree or one names two articles", () => {
    expect(article("3346050969815830784", "NGC 5474")).toBeUndefined();
    const ambiguous = articleLookup([
      match("HD 1", "A"),
      match("HD 1", "B"),
      match("HD 1", "A"),
    ]);
    expect(ambiguous("HD 1")).toBeUndefined();
  });
});
