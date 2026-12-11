import { describe, expect, it } from "vitest";
import {
  describeConstellations,
  describeField,
  formatDeclination,
  formatRightAscension,
  plateSolveDetails,
  skyPosition,
  skyPositionDetails,
} from "@/utils/sky/sky-position";
import { northUp, rosette } from "@/utils/sky/test-helpers";

describe("skyPosition", () => {
  it("finds the middle, size and pixel scale of the Rosette's photograph", () => {
    const position = skyPosition(rosette, 4585, 3475, 35);
    expect(position.center.ra).toBeCloseTo(97.924, 2);
    expect(position.center.dec).toBeCloseTo(5.0, 2);
    expect(position.width).toBeCloseTo(1.56, 2);
    expect(position.height).toBeCloseTo(1.18, 2);
    expect(position.pixelScale).toBeCloseTo(1.227, 3);
    expect(position.constellations).toEqual(["Mon"]);
  });

  it("lists every constellation a photograph shows, the one it shows most of first", () => {
    // A wide field around the Orion Nebula, 20 degrees across.
    const { constellations } = skyPosition(
      northUp(83.82, -5.39, 0.02),
      1000,
      1000,
      35,
    );
    expect(constellations[0]).toBe("Ori");
    expect(constellations.toSorted()).toEqual([
      "CMa",
      "Eri",
      "Lep",
      "Mon",
      "Ori",
    ]);
    expect(new Set(constellations).size).toBe(constellations.length);
  });
});

describe("formatRightAscension", () => {
  it.each([
    [97.924, "6h 31m 42s"],
    [0, "0h 00m 00s"],
    [15.0083, "1h 00m 02s"],
  ])("writes %f° as %s", (degrees, text) => {
    expect(formatRightAscension(degrees)).toBe(text);
  });

  it("carries a second rounded up to 60 into the minutes and hours", () => {
    expect(formatRightAscension(14.99999)).toBe("1h 00m 00s");
    expect(formatRightAscension(359.99999)).toBe("0h 00m 00s");
  });
});

describe("formatDeclination", () => {
  it.each([
    [5.0017, "+5° 00′ 06″"],
    [-16.716, "−16° 42′ 58″"],
    [0, "0° 00′ 00″"],
    [-89.99999, "−90° 00′ 00″"],
  ])("writes %f° as %s", (degrees, text) => {
    expect(formatDeclination(degrees)).toBe(text);
  });
});

describe("describeField", () => {
  it("gives fields of a degree or more in degrees", () => {
    expect(describeField(1.56, 1.18)).toMatch(/^1\.6° × 1\.2°/);
    expect(describeField(24.3, 16.2)).toMatch(/^24° × 16°/);
  });

  it("gives smaller fields in arcminutes", () => {
    expect(describeField(0.6, 0.4)).toMatch(/^36′ × 24′/);
  });

  it("compares the longer side with the full moon", () => {
    expect(describeField(1.56, 1.18)).toBe(
      "1.6° × 1.2°, about as wide in our sky as three full moons",
    );
    expect(describeField(1.18, 1.56)).toMatch(/as three full moons$/);
    expect(describeField(24.3, 16.2)).toMatch(/as 47 full moons$/);
    expect(describeField(0.6, 0.4)).toMatch(
      /about as wide in our sky as the full moon$/,
    );
    expect(describeField(0.25, 0.17)).toMatch(
      /about half as wide in our sky as the full moon$/,
    );
    expect(describeField(0.17, 0.11)).toMatch(
      /about a third as wide in our sky as the full moon$/,
    );
    expect(describeField(0.02, 0.01)).toMatch(
      /less than a tenth as wide in our sky as the full moon$/,
    );
  });
});

describe("describeConstellations", () => {
  it("names one constellation alone, in full", () => {
    expect(describeConstellations(["Mon"])).toBe("Monoceros");
  });

  it("says the others are only partly shown", () => {
    expect(describeConstellations(["Mon", "Ori"])).toBe(
      "Monoceros and part of Orion",
    );
    expect(describeConstellations(["Ori", "Tau", "Mon", "Gem"])).toBe(
      "Orion and parts of Taurus, Monoceros, and Gemini",
    );
  });
});

describe("skyPositionDetails", () => {
  it("lists how to find the Rosette by eye", () => {
    expect(skyPositionDetails(skyPosition(rosette, 4585, 3475, 35)))
      .toMatchInlineSnapshot(`
      [
        {
          "label": "Constellation",
          "value": "Monoceros",
        },
        {
          "label": "Best seen",
          "value": "February evenings, high in the south",
        },
        {
          "label": "Finding it",
          "value": "About a fist at arm’s length to the left of Betelgeuse",
        },
        {
          "label": "Field",
          "value": "1.6° × 1.2°, about as wide in our sky as three full moons",
        },
      ]
    `);
  });
});

describe("plateSolveDetails", () => {
  it("lists the Rosette's coordinates and pixel scale", () => {
    expect(plateSolveDetails(skyPosition(rosette, 4585, 3475, 35)))
      .toMatchInlineSnapshot(`
      [
        {
          "label": "Center",
          "value": "RA 6h 31m 42s, Dec +5° 00′ 05″",
        },
        {
          "label": "Pixel scale",
          "value": "1.23″ per pixel",
        },
      ]
    `);
  });
});
