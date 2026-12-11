import { describe, expect, it } from "vitest";
import { angleWriter } from "./angles";

describe("writing angles on the sky", () => {
  it.each([
    [24.3, "24°"],
    [1.56, "1.6°"],
    [0.6, "36′"],
  ])("writes %s° as %s", (degrees, written) => {
    expect(angleWriter(degrees)(degrees)).toBe(written);
  });

  it("writes a shorter angle in the longest one's unit", () => {
    expect(angleWriter(1.56)(0.6)).toBe("0.6°");
  });
});
