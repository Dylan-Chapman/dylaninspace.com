import { describe, expect, it } from "vitest";
import { photographLinkAddress } from "./photograph-link";

const labeled = ["NGC 5474", "NGC 5477", "LEDA 2480744"];

describe("photographLinkAddress", () => {
  it("labels every object when none is named", () => {
    expect(photographLinkAddress(undefined, labeled)).toBe(
      "#photograph?labels",
    );
  });

  it("chooses the object without labeling the others", () => {
    expect(photographLinkAddress("NGC 5474", labeled)).toBe(
      "#photograph?object=NGC%205474",
    );
  });

  it("chooses a galaxy behind by its name in SIMBAD", () => {
    expect(photographLinkAddress("LEDA 2480744", labeled)).toBe(
      "#photograph?object=LEDA%202480744",
    );
  });

  it("stops the build for a name the photograph doesn't label", () => {
    expect(() => photographLinkAddress("NGC 5475", labeled)).toThrow(
      /NGC 5475/,
    );
    expect(() => photographLinkAddress("NGC 5474", [])).toThrow(/NGC 5474/);
  });

  it("stops the build outside an image's text", () => {
    expect(() => photographLinkAddress(undefined, undefined)).toThrow();
  });
});
