import { describe, expect, it } from "vitest";
import { withChoice } from "./label-choices";

describe("choosing how an image's objects are labeled", () => {
  it("adds a name to the end of its list", () => {
    expect(withChoice({ hidden: ["A"] }, "hidden", "B", true)).toEqual({
      hidden: ["A", "B"],
    });
  });

  it("starts a list that isn't there yet, and leaves the other alone", () => {
    expect(
      withChoice({ hidden: ["A"] }, "namesBelow", "HD 41997", true),
    ).toEqual({ hidden: ["A"], namesBelow: ["HD 41997"] });
  });

  it("lists a name only once, however often it's chosen", () => {
    expect(withChoice({ hidden: ["A"] }, "hidden", "A", true)).toEqual({
      hidden: ["A"],
    });
  });

  it("takes a name back out of its list", () => {
    expect(withChoice({ hidden: ["A", "B"] }, "hidden", "A", false)).toEqual({
      hidden: ["B"],
    });
  });

  it("drops a list left empty", () => {
    expect(
      withChoice(
        { hidden: ["A"], namesBelow: ["B"] },
        "namesBelow",
        "B",
        false,
      ),
    ).toEqual({ hidden: ["A"] });
  });
});
