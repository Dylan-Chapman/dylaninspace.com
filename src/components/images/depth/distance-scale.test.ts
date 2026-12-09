import { describe, expect, it } from "vitest";
import { lightYearsInWords } from "./distance-scale";

describe("how far from Earth the reader is, in words", () => {
  it("writes out the light-years, to the nearest ten", () => {
    expect(lightYearsInWords(4954)).toBe("4,950");
    expect(lightYearsInWords(268_647)).toBe("268,650");
  });

  it("counts in millions past a million, to a tenth of one", () => {
    expect(lightYearsInWords(1_305_630)).toBe("1.3 million");
    expect(lightYearsInWords(19_250_000)).toBe("19.3 million");
  });

  it("keeps the tenths when they're none, so the words don't change length", () => {
    expect(lightYearsInWords(11_960_000)).toBe("12.0 million");
    expect(lightYearsInWords(21_000_000)).toBe("21.0 million");
  });
});
