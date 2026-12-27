import { describe, expect, it } from "vitest";
import type { StarDetails } from "@/utils/stars";
import { textOf } from "./sentences";
import {
  describeStar,
  paragraphsOf,
  rulesOf,
  starTag,
  stellarRange,
} from "./summary";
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

it("groups observations together in the development report", () => {
  const object = { distance: 5200, name: "the Rosette Nebula", galaxy: false };
  const source = star({
    kind: "RG*",
    distinction: "near",
    temperature: 3800,
    variable: "LPV",
  });
  const rules = (chosen: typeof source) =>
    rulesOf(describeStar(chosen, object));
  expect(rules(source)).toEqual([
    "near",
    "Cool star",
    "Classification RG*",
    "Variability LPV",
  ]);
  expect(rules(star({ kind: "G?" }))).toEqual(["Galaxy identification"]);
  expect(rules(star())).toEqual([]);
});

it("puts where a star is first, then what it is, what's around it, and what it does", () => {
  const description = describeStar(
    star({
      ...wellMeasured,
      distinction: "nearest",
      temperature: 5770,
      companions: [{ name: "HD 1" }],
      planets: [{ name: "HD 2 b" }],
      variable: "SOLAR_LIKE",
      properMotion: 500,
    }),
    { distance: 5200, name: "the Rosette Nebula", galaxy: false },
  );
  const [where, nature, around, behavior] =
    paragraphsOf(description).map(textOf);
  expect(where).toMatch(/away.*nearest/);
  expect(nature).toContain("as hot as the Sun");
  expect(around).toMatch(/companion star, HD 1\. It has a known planet/);
  expect(behavior).toMatch(/sunspots.*full Moon/);
});

it("gives a star with nothing else known only its distance", () => {
  const description = describeStar(star(), {
    distance: 5200,
    name: "the Rosette Nebula",
    galaxy: false,
  });
  expect(paragraphsOf(description)).toHaveLength(1);
});

it("says how fast a star moves in place of only saying that it does", () => {
  const { kind, behavior } = said(star({ kind: "PM*", properMotion: 500 }));
  expect(kind).toBeUndefined();
  expect(behavior).toContain("full Moon");
  expect(said(star({ kind: "PM*" })).kind).toContain("moving quickly");
});

it("says what being young means only when there's nothing else to say", () => {
  expect(said(star({ kind: "Y*O" })).nature).toContain("gathering gas");
  for (const fact of [{ temperature: 3800 }, { variable: "ECL" }])
    expect(said(star({ kind: "Y*O", ...fact })).nature ?? "").not.toContain(
      "gathering gas",
    );
});

it("says once that a planet dims its star", () => {
  const planets = [{ name: "KELT-7 b" }];
  const known = said(star({ variable: "EP", planets }));
  expect(known.planets).toContain("dims the star");
  expect(known.behavior).toBeUndefined();
  const dips = said(star({ variable: "EP", possiblePlanets: { dips: 1 } }));
  expect(dips.planets).toContain("dips");
  expect(dips.behavior).toBeUndefined();
});

it("says that a planet dims its star when the sentence about its planets doesn't", () => {
  for (const planets of [
    {},
    { planets: [{ name: "A b" }, { name: "A c" }] },
    { possiblePlanets: { wobble: 6 } },
    { possiblePlanets: { wobble: 6, dips: 1 } },
  ])
    expect(said(star({ variable: "EP", ...planets })).behavior).toContain(
      "as if a planet were passing",
    );
});

it("says when a star is a red dwarf, in place of only calling it small and cool", () => {
  const small = star({ kind: "LM*", parallax: 33.9, parallaxError: 0.02 });
  const near = { likely: 96, nearest: 95, farthest: 97 };
  const { kind, nature } = said({ ...small, ...near, color: 2.27 });
  expect(kind).toBeUndefined();
  expect(nature).toContain("red dwarf");
});

it("doesn't call a star a white dwarf when it's far too bright to be one", () => {
  const { kind, nature } = said(star({ kind: "WD*", ...wellMeasured }));
  expect(kind).toBeUndefined();
  expect(nature).toBeUndefined();
});

it("leaves out all stellar observations for a possible galaxy", () => {
  const { where, nature, behavior } = said(
    star({
      kind: "G?",
      distinction: "nearest",
      variable: "ECL",
      temperature: 3800,
    }),
  );
  expect(where).not.toContain("nearest");
  expect(nature).toBeUndefined();
  expect(behavior).toBeUndefined();
});

// The exact words, in one place. When a sentence is reworded on purpose, run
// `npx vitest -u` to update them, and read the change before committing.
describe("the panel's wording", () => {
  it("says each kind of sentence in these words", () => {
    const summary = (details?: Omit<StarDetails, "gaia">, distance = inFront) =>
      said(star(details, distance));
    expect({
      hot: summary({ temperature: 9000, hotStarTemperature: 10_500 }).nature,
      hotRange: summary({
        temperature: 13_000,
        temperatureRange: [10_400, 16_200],
      }).nature,
      mayBeHot: summary({ temperature: 7300, hotStarTemperature: 14_600 })
        .nature,
      hotByType: summary({ spectralType: "O5V((f))z" }).nature,
      eclipsing: summary({ variable: "ECL" }).behavior,
      unknownChange: summary({ variable: "RCB" }).behavior,
      inFront: summary().where,
      inFrontRoughly: summary({ parallax: 0.2, parallaxError: 0.1 }).where,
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
        "asFarAs": "About 5,000 light-years away, possibly in or near the Rosette Nebula.",
        "behind": "About 8,000 light-years away, 3,000 light-years behind the Rosette Nebula.",
        "eclipsing": "It dims regularly, as if two stars were passing in front of each other.",
        "estimated": "The dashed line shows the range of the estimate, which is based on its color and brightness and how stars are distributed in this direction.",
        "estimatedFromParallax": "The dashed line shows the range of the estimate, which is based on how stars are distributed in this direction.",
        "galaxy": "This galaxy lies far beyond the Milky Way. The distance estimate assumes it’s a star, so it doesn’t apply.",
        "galaxyCenter": "This may be a galaxy’s bright center far beyond the Milky Way. If so, the distance estimate for a star doesn’t apply.",
        "hot": "Gaia’s estimate suggests it’s about twice as hot as the Sun’s surface.",
        "hotByType": "Its spectrum suggests it’s about seven times as hot as the Sun’s surface.",
        "hotRange": "Gaia’s estimate suggests it’s two to three times as hot as the Sun’s surface.",
        "inFront": "About 1,520 light-years away, 3,700 light-years in front of the Rosette Nebula.",
        "inFrontRoughly": "Roughly 1,520 light-years away, in front of the Rosette Nebula.",
        "mayBeHot": "It may be a hot star, but Gaia’s temperature estimates disagree.",
        "maybeGalaxy": "This may be a galaxy far beyond the Milky Way. If so, the distance estimate for a star doesn’t apply.",
        "measuredWell": "Gaia measured the distance well. The dashed line spans 1,480 to 1,570 light-years.",
        "onlyJust": "Gaia could only just measure the distance. The dashed line spans 3,000 to 6,000 light-years.",
        "poorFit": "Gaia’s measurements fit a single star poorly. A close companion could make the distance less certain than the dashed line suggests (1,480 to 1,570 light-years).",
        "precisely": "Gaia measured its distance to within about 10 light-years.",
        "rangeOnly": "The dashed line shows the uncertainty in distance, from 7,000 to 9,000 light-years.",
        "roughly": "Gaia measured the distance roughly. The dashed line spans 1,900 to 2,800 light-years.",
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
          "brightnessRange": undefined,
          "fit": "good (RUWE 1.02)",
          "gaia": "3131777319158582272",
          "papers": "1 paper",
          "parallax": "2.140 ± 0.031 mas",
          "properMotion": undefined,
          "simbad": "2MASS J06315871+0458391",
          "spectralType": "B1V (main sequence)",
          "temperature": "10,500 K",
          "variable": "an eclipsing pair",
        },
        "disagreeing": {
          "brightness": "magnitude 11.4",
          "brightnessRange": undefined,
          "fit": undefined,
          "gaia": "3131777319158582272",
          "papers": "12 papers",
          "parallax": undefined,
          "properMotion": undefined,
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
