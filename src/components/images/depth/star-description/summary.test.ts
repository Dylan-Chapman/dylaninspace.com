import { describe, expect, it } from "vitest";
import type { StarDetails } from "@/utils/stars";
import { starTag, stellarRange } from "./summary";
import { measurementsOf } from "./measurements";
import { inFront, said, star, wellMeasured } from "./test-helpers";

describe("a chosen star's distance on the stage and the scale", () => {
  it("keeps the name of NGC 5473 without giving it a star's range", () => {
    const galaxy = star({
      simbad: "NGC 5473",
      kind: "GiG",
      parallax: -0.237,
      parallaxError: 0.266,
    });
    expect(starTag(galaxy)).toBe("NGC 5473");
    expect(stellarRange(galaxy)).toBeUndefined();
  });

  it("leaves a distance off the tag and the scale for an unnamed possible galaxy", () => {
    for (const source of [star({ kind: "G?" }), star({ variable: "AGN" })]) {
      expect(starTag(source)).toBe("This object");
      expect(stellarRange(source)).toBeUndefined();
    }
  });

  it("keeps a star's range when the parallax puts it nearby or the details are unavailable", () => {
    for (const source of [star({ kind: "G", ...wellMeasured }), star()]) {
      expect(starTag(source)).toMatch(/ ly$/);
      expect(stellarRange(source)).toMatchObject(inFront);
    }
  });
});

// The exact words, in one place. When a sentence is reworded on purpose, run
// `npx vitest -u` to update them, and read the change before committing.
describe("the panel's wording", () => {
  it("says each kind of sentence in these words", () => {
    const summary = (details?: Omit<StarDetails, "gaia">, distance = inFront) =>
      said(star(details, distance));
    expect({
      hot: summary({ temperature: 9000, hotStarTemperature: 10_500 }).notable,
      hotRange: summary({
        temperature: 13_000,
        temperatureRange: [10_400, 16_200],
      }).notable,
      mayBeHot: summary({ temperature: 7300, hotStarTemperature: 14_600 })
        .notable,
      hotByType: summary({ spectralType: "O5V((f))z" }).notable,
      eclipsing: summary({ variable: "ECL" }).notable,
      unknownChange: summary({ variable: "RCB" }).notable,
      inFront: summary().where,
      behind: summary(undefined, {
        likely: 7900,
        nearest: 6800,
        farthest: 9100,
      }).where,
      asFarAs: summary(undefined, {
        likely: 5000,
        nearest: 4600,
        farthest: 5700,
      }).where,
      galaxy: summary({ kind: "G" }).where,
      maybeGalaxy: summary({ kind: "G?" }).where,
      galaxyCenter: summary({ variable: "AGN" }).where,
      measuredWell: summary(wellMeasured).certainty,
      poorFit: summary({ ...wellMeasured, ruwe: 2.31 }).certainty,
      precisely: summary(
        { parallax: 10.45, parallaxError: 0.02 },
        { likely: 312, nearest: 310, farthest: 314 },
      ).certainty,
      roughly: summary(
        { parallax: 0.42, parallaxError: 0.09 },
        { likely: 2300, nearest: 1930, farthest: 2800 },
      ).certainty,
      onlyJust: summary(
        { parallax: 0.15, parallaxError: 0.09 },
        { likely: 4100, nearest: 2900, farthest: 6300 },
      ).certainty,
      estimated: summary(
        { parallax: 0.05, parallaxError: 0.12 },
        { likely: 7900, nearest: 6800, farthest: 9100 },
      ).certainty,
      estimatedFromParallax: summary(
        { parallax: 0.05, parallaxError: 0.12, fromParallaxAlone: true },
        { likely: 7900, nearest: 6800, farthest: 9100 },
      ).certainty,
      rangeOnly: summary(undefined, {
        likely: 7900,
        nearest: 6800,
        farthest: 9100,
      }).certainty,
    }).toMatchInlineSnapshot(`
      {
        "asFarAs": "It’s about 5,000 light-years from Earth, perhaps as far away as the Rosette Nebula itself.",
        "behind": "It’s about 8,000 light-years from Earth, 3,000 light-years behind the Rosette Nebula.",
        "eclipsing": "Gaia saw it dim at regular intervals, as a pair of stars does when one passes in front of the other.",
        "estimated": "It’s too far or too faint for Gaia to measure its distance directly, so the dashed line, from 7,000 to 9,000 light-years, is an estimate from its color and brightness, and from how stars are usually spread in this direction.",
        "estimatedFromParallax": "It’s too far or too faint for Gaia to measure its distance directly, so the dashed line, from 7,000 to 9,000 light-years, is an estimate from how stars are usually spread in this direction.",
        "galaxy": "This galaxy lies far beyond the Milky Way. The distance estimate based on Gaia’s measurements assumes we’re looking at a star, so it doesn’t apply here.",
        "galaxyCenter": "Gaia’s measurements suggest this is the bright center of a galaxy far beyond the Milky Way. If so, we can’t estimate its distance as we would for a star.",
        "hot": "It’s a hot star, about twice as hot as the Sun at its surface.",
        "hotByType": "Its spectrum shows it’s one of the hottest kinds of star, about seven times as hot as the Sun at its surface.",
        "hotRange": "It’s a hot star, two to three times as hot as the Sun at its surface.",
        "inFront": "It’s about 1,520 light-years from Earth, 3,700 light-years in front of the Rosette Nebula.",
        "mayBeHot": "It may be a hot star, though Gaia’s two estimates of its temperature disagree.",
        "maybeGalaxy": "This may be a galaxy far beyond the Milky Way. If so, we can’t estimate its distance as we would for a star.",
        "measuredWell": "Gaia measured its distance well: the dashed line shows it’s between 1,480 and 1,570 light-years away.",
        "onlyJust": "Gaia could only just measure its distance, so the dashed line runs all the way from 3,000 to 6,000 light-years.",
        "poorFit": "The dashed line runs from 1,480 to 1,570 light-years, but Gaia’s measurements of it don’t fit a single star well, often a sign of a close companion, so its distance may be even less certain than that.",
        "precisely": "Gaia measured its distance to within about 10 light-years.",
        "rangeOnly": "The dashed line shows the uncertainty in its distance: between 7,000 and 9,000 light-years away.",
        "roughly": "Gaia measured its distance only roughly, so the dashed line runs from 1,900 to 2,800 light-years.",
        "unknownChange": "Gaia saw its brightness change over time.",
      }
    `);
  });

  it("writes out the details in these words", () => {
    expect({
      agreeing: measurementsOf(
        star({
          ...wellMeasured,
          temperature: 9000,
          hotStarTemperature: 10_500,
          ruwe: 1.02,
          variable: "ECL",
          simbad: "2MASS J06315871+0458391",
          spectralType: "B1V",
          papers: 1,
        }),
      ),
      range: measurementsOf(
        star({ temperature: 9400, temperatureRange: [7100, 12_600] }),
      ).temperature,
      disagreeing: measurementsOf(
        star({ temperature: 7300, hotStarTemperature: 14_600, papers: 12 }),
      ),
      poorFit: measurementsOf(star({ ruwe: 2.31 })).fit,
    }).toMatchInlineSnapshot(`
      {
        "agreeing": {
          "brightness": "magnitude 11.4",
          "fit": "good (RUWE 1.02)",
          "gaia": "3131777319158582272",
          "papers": "1 paper",
          "parallax": "2.140 ± 0.031 mas",
          "simbad": "2MASS J06315871+0458391",
          "spectralType": "B1V",
          "temperature": "10,500 K",
          "variable": "an eclipsing pair",
        },
        "disagreeing": {
          "brightness": "magnitude 11.4",
          "fit": undefined,
          "gaia": "3131777319158582272",
          "papers": "12 papers",
          "parallax": undefined,
          "simbad": undefined,
          "spectralType": undefined,
          "temperature": "7,300 K or 14,600 K (two estimates that disagree)",
          "variable": undefined,
        },
        "poorFit": "poor (RUWE 2.31)",
        "range": "7,100–12,600 K",
      }
    `);
  });
});
