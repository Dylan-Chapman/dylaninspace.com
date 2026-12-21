import { describe, expect, it } from "vitest";
import { NO_COLOR, readStars } from "../../src/utils/stars.ts";
import type { FetchedStar } from "./build-stars.ts";
import { starDetailsJson, starsBin } from "./star-files.ts";

const stars: FetchedStar[] = [
  {
    x: 1480.25,
    y: 1020.5,
    magnitude: 6.789,
    color: 0.12,
    distance: 5180.4,
    nearest: 4870.6,
    farthest: 5530,
    details: { gaia: "3131243815503954304", simbad: "HD 46150" },
  },
  {
    x: 212.5,
    y: 1873.125,
    magnitude: 18.95,
    color: null,
    distance: 61_000,
    nearest: 40_000,
    farthest: 1_400_000,
    details: { gaia: "3131243811207678976", temperature: 4120 },
  },
];

const photographed = { peak: 1.25, spread: 36.5 };
const placedOn = { width: 4585, height: 3475 };

describe("stars.bin", () => {
  it("saves distances in light-years, and brightness and color in thousandths", () => {
    const saved = readStars(starsBin(stars, photographed, placedOn).buffer);
    expect(Array.from(saved.distance)).toEqual([5180, 61_002]);
    expect(Array.from(saved.nearest)).toEqual([4871, 39_999]);
    expect(Array.from(saved.farthest)).toEqual([5530, 1_000_000]);
    expect(Array.from(saved.magnitude)).toEqual([6789, 18_950]);
    expect(Array.from(saved.color)).toEqual([120, NO_COLOR]);
  });

  it("saves how the photograph shows a star of magnitude 13", () => {
    const saved = readStars(starsBin(stars, photographed, placedOn).buffer);
    expect(saved.photographed).toEqual(photographed);
  });

  it("saves the size of the photograph the stars were placed on, so a resized copy can be caught", () => {
    const saved = readStars(starsBin(stars, photographed, placedOn).buffer);
    expect(saved.placedOn).toEqual(placedOn);
  });
});

describe("star-details.json", () => {
  it("puts each star's details on its own line, in the same order as stars.bin", () => {
    expect(starDetailsJson(stars)).toBe(
      "[\n" +
        '{"gaia":"3131243815503954304","simbad":"HD 46150"},\n' +
        '{"gaia":"3131243811207678976","temperature":4120}\n' +
        "]\n",
    );
  });
});
