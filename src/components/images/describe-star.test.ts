import { describe, expect, it } from "vitest";
import type { StarDetails } from "@/utils/stars";
import {
  describeStar,
  gaiaTemperature,
  lookUp,
  measurementsOf,
  nameOf,
  roughly,
  temperatureOfType,
  type ChosenStar,
} from "./describe-star";

const rosette = { distance: 5200, name: "the Rosette Nebula" };

// A star about 1,520 light-years away, well in front of the Rosette, whose
// distance Gaia measured well.
const inFront = { likely: 1520, nearest: 1480, farthest: 1565 };
const wellMeasured = { parallax: 2.14, parallaxError: 0.031 };

function star(
  details?: Omit<StarDetails, "gaia">,
  distance: Pick<ChosenStar, "likely" | "nearest" | "farthest"> = inFront,
): ChosenStar {
  return {
    ...distance,
    magnitude: 11.43,
    details: details && { gaia: "3131777319158582272", ...details },
  };
}

// The panel keeps "light-years" on one line with an invisible word joiner,
// which is left out here so the sentences read as they're typed.
const plain = (text?: string) => text?.replaceAll("⁠", "");
const said = (chosen: ChosenStar) => {
  const { kind, where, notable, certainty } = describeStar(chosen, rosette);
  return {
    kind,
    where: plain(where)!,
    notable,
    certainty: plain(certainty)!,
  };
};

// The rules below check which kind of sentence the panel chose, and the
// numbers in it, rather than its exact words. Each kind of sentence is told
// apart by a phrase only it has, so rewording a sentence means changing only
// its phrase here. The exact words are checked once, in "the panel's wording"
// at the end.
function kindOf<Kind extends string>(
  sentence: string | undefined,
  phrases: [Kind, RegExp][],
): Kind | undefined {
  if (sentence === undefined) return undefined;
  const found = phrases.find(([, phrase]) => phrase.test(sentence));
  if (!found) throw new Error(`No kind of sentence matches “${sentence}”`);
  return found[0];
}

/** What the summary's one extra sentence is about, if it has one. */
const extraSentence = (chosen: ChosenStar) =>
  kindOf(said(chosen).notable, [
    ["brightness changes", /^Gaia saw/],
    ["hot by its spectral type", /spectrum/],
    ["may be hot", /may be a hot star/],
    ["hot", /hot star/],
  ]);

/** Where the summary puts the star, next to the photographed object. */
const placed = (chosen: ChosenStar) =>
  kindOf(said(chosen).where, [
    ["distance doesn't apply", /apply/],
    ["as far as the object", /as far away as/],
    ["in front", /in front of/],
    ["behind", /behind/],
  ]);

/** How well the details say the star's distance is known. */
const distanceKnown = (chosen: ChosenStar) =>
  kindOf(said(chosen).certainty, [
    ["poor fit", /single star/],
    ["precisely", /within about/],
    ["only just", /only just/],
    ["roughly", /roughly/],
    ["estimated", /estimate/],
    ["well", /well/],
    ["range only", /uncertainty/],
  ]);

const temperatureIn = (chosen: ChosenStar) =>
  measurementsOf(chosen).temperature;
const temperatureOf = (details: Omit<StarDetails, "gaia">) =>
  gaiaTemperature({ gaia: "1", ...details });

describe("a temperature Gaia gives as one number", () => {
  it("takes the hot-star fit when the two fits agree", () => {
    expect(
      temperatureOf({ temperature: 9000, hotStarTemperature: 10_500 }),
    ).toEqual({ kelvin: 10_500 });
    expect(
      extraSentence(star({ temperature: 9000, hotStarTemperature: 10_500 })),
    ).toBe("hot");
  });

  it("counts fits a third apart as agreeing", () => {
    expect(
      temperatureOf({ temperature: 9000, hotStarTemperature: 12_000 }),
    ).toEqual({ kelvin: 12_000 });
  });

  it("gives the only fit when its range is narrow", () => {
    expect(temperatureOf({ temperature: 5850 })).toEqual({ kelvin: 5850 });
    expect(temperatureIn(star({ temperature: 5850 }))).toContain("5,850");
    expect(extraSentence(star({ temperature: 5850 }))).toBeUndefined();
  });

  it("calls a star hot from a single fit of at least 10,000 K", () => {
    expect(extraSentence(star({ temperature: 10_000 }))).toBe("hot");
    expect(extraSentence(star({ temperature: 9900 }))).toBeUndefined();
  });

  it("takes the hot-star fit when the star is hot by both fits, even though they disagree", () => {
    const hotEitherWay = { temperature: 11_200, hotStarTemperature: 19_800 };
    expect(temperatureOf(hotEitherWay)).toEqual({ kelvin: 19_800 });
    expect(extraSentence(star(hotEitherWay))).toBe("hot");
  });

  it("takes the hot-star fit for a star SIMBAD lists as type B, even though the fits disagree", () => {
    const typeB = {
      temperature: 7400,
      hotStarTemperature: 22_500,
      spectralType: "B1V",
    };
    expect(temperatureOf(typeB)).toEqual({ kelvin: 22_500 });
    expect(extraSentence(star(typeB))).toBe("hot");
  });

  it("takes the hot-star fit for a star SIMBAD lists only as type OB", () => {
    const typeOB = {
      temperature: 8100,
      hotStarTemperature: 27_000,
      spectralType: "OB",
    };
    expect(temperatureOf(typeOB)).toEqual({ kelvin: 27_000 });
    expect(extraSentence(star(typeOB))).toBe("hot");
  });
});

describe("a temperature Gaia's fits disagree on", () => {
  // Dust in front of a hot star can make it look like a cooler one to the
  // general fit.
  const reddened = {
    temperature: 7300,
    hotStarTemperature: 14_600,
    spectralType: "A2",
  };

  it("gives both fits in the details", () => {
    expect(temperatureOf(reddened)).toEqual({ either: [7300, 14_600] });
    const shown = temperatureIn(star(reddened));
    expect(shown).toContain("7,300");
    expect(shown).toContain("14,600");
  });

  it("says in the summary that the star may be hot", () => {
    expect(extraSentence(star(reddened))).toBe("may be hot");
  });

  it("says nothing about heat in the summary when neither fit is hot", () => {
    const cool = { temperature: 4900, hotStarTemperature: 7000 };
    expect(temperatureOf(cool)).toEqual({ either: [4900, 7000] });
    expect(extraSentence(star(cool))).toBeUndefined();
  });
});

describe("a temperature Gaia gives only to a wide range", () => {
  it("gives the range in the details", () => {
    const uncertain = {
      temperature: 9400,
      temperatureRange: [7100, 12_600] as [number, number],
    };
    expect(temperatureOf(uncertain)).toEqual({ range: [7100, 12_600] });
    const shown = temperatureIn(star(uncertain));
    expect(shown).toContain("7,100");
    expect(shown).toContain("12,600");
  });

  it("calls a star hot only when all of its range is", () => {
    expect(
      extraSentence(
        star({ temperature: 9400, temperatureRange: [7100, 12_600] }),
      ),
    ).toBeUndefined();
    expect(
      extraSentence(
        star({ temperature: 13_000, temperatureRange: [10_400, 16_200] }),
      ),
    ).toBe("hot");
  });

  it("compares the whole range with the Sun", () => {
    expect(
      said(star({ temperature: 13_000, temperatureRange: [10_400, 16_200] }))
        .notable,
    ).toContain("two to three times");
  });

  it("gives the hot-star fit's range when that fit is taken", () => {
    expect(
      temperatureOf({
        temperature: 12_000,
        hotStarTemperature: 21_000,
        hotStarTemperatureRange: [15_000, 29_000],
      }),
    ).toEqual({ range: [15_000, 29_000] });
  });
});

describe("an O star", () => {
  // HD 46150, one of the hot stars that light the Rosette, which Gaia puts
  // far too cool.
  const hd46150 = star({
    temperature: 9800,
    hotStarTemperature: 31_000,
    spectralType: "O5V((f))z",
    simbad: "HD 46150",
    papers: 180,
  });

  it("takes its temperature from its spectral type", () => {
    expect(extraSentence(hd46150)).toBe("hot by its spectral type");
    // About 40,900 K, seven times the Sun's 5,772 K.
    expect(said(hd46150).notable).toContain("seven times");
  });

  it("leaves Gaia's temperature out of the details", () => {
    expect(temperatureIn(hd46150)).toBeUndefined();
    expect(measurementsOf(hd46150).spectralType).toBe("O5V((f))z");
  });

  it("keeps Gaia's temperature in the details when the summary describes how its brightness changes instead", () => {
    const eclipsing = star({
      temperature: 9800,
      hotStarTemperature: 31_000,
      spectralType: "O8V",
      variable: "ECL",
    });
    expect(temperatureIn(eclipsing)).toContain("31,000");
  });

  it.each([
    ["O5V((f))z", "a dwarf", 40_863],
    ["O7", "a dwarf, with no luminosity class", 36_873],
    ["O9.5IV", "a subgiant, counted with the dwarfs", 31_886],
    ["O6.5III", "a giant", 37_135],
    ["O9.7Ib", "a supergiant past O9.5, which gets O9.5's", 30_462],
    ["O2If*", "a supergiant before O3, which gets O3's", 42_233],
  ])("finds the temperature of type %s, %s", (type, _, kelvin) => {
    expect(temperatureOfType(type)).toBe(kelvin);
  });

  it("finds no temperature for another type, or an O type without a number", () => {
    expect(temperatureOfType("B0.5V")).toBeUndefined();
    expect(temperatureOfType("OB")).toBeUndefined();
    expect(temperatureOfType(undefined)).toBeUndefined();
  });
});

describe("a star's name", () => {
  it("calls a star by its SIMBAD name once SIMBAD lists it in at least 10 papers", () => {
    expect(nameOf({ gaia: "1", simbad: "HD 46150", papers: 180 })).toBe(
      "HD 46150",
    );
    expect(nameOf({ gaia: "1", simbad: "HD 259135", papers: 10 })).toBe(
      "HD 259135",
    );
    expect(
      nameOf({ gaia: "1", simbad: "TYC 154-2153-1", papers: 9 }),
    ).toBeUndefined();
  });

  it("never calls a star by its Gaia DR3 name", () => {
    expect(
      nameOf({
        gaia: "3131777319158582272",
        simbad: "Gaia DR3 3131777319158582272",
        papers: 25,
      }),
    ).toBeUndefined();
  });

  it("lists SIMBAD's name in the details only when the heading doesn't give it", () => {
    expect(
      measurementsOf(star({ simbad: "HD 46150", papers: 180 })).simbad,
    ).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "TYC 154-2153-1", papers: 3 })).simbad,
    ).toBe("TYC 154-2153-1");
    expect(
      measurementsOf(
        star({ simbad: "Gaia DR3 3131777319158582272", papers: 2 }),
      ).simbad,
    ).toBeUndefined();
  });
});

describe("a galaxy in SIMBAD", () => {
  const unmeasured = { parallax: 0.04, parallaxError: 0.21 };

  it("is described as a galaxy, whose distance doesn't apply", () => {
    const galaxy = star({ kind: "G", ...unmeasured });
    expect(said(galaxy).kind).toMatch(/galaxy/);
    expect(placed(galaxy)).toBe("distance doesn't apply");
  });

  it("is described as possibly a galaxy when SIMBAD isn't sure", () => {
    const galaxy = said(star({ kind: "G?", ...unmeasured }));
    expect(galaxy.kind).toMatch(/possibly/i);
    expect(galaxy.where).toMatch(/possibly/);
  });

  it("is described as a galaxy when Gaia measured no parallax at all", () => {
    expect(placed(star({ kind: "QSO" }))).toBe("distance doesn't apply");
  });

  it("isn't called a hot star", () => {
    expect(
      extraSentence(star({ kind: "G", ...unmeasured, temperature: 11_500 })),
    ).toBeUndefined();
  });

  it("isn't described as a star even when Gaia saw its brightness change", () => {
    const varying = star({ kind: "G", ...unmeasured, variable: "ECL" });
    expect(extraSentence(varying)).toBeUndefined();
    expect(measurementsOf(varying).variable).toMatch(/eclipsing/);
  });

  it("isn't called a hot star when SIMBAD isn't sure it's a galaxy", () => {
    expect(
      extraSentence(star({ kind: "G?", ...unmeasured, temperature: 11_500 })),
    ).toBeUndefined();
  });

  it("is described as a star when Gaia's parallax puts it inside the Milky Way", () => {
    const nearby = star({ kind: "G", parallax: 0.66, parallaxError: 0.03 });
    expect(said(nearby).kind).toBeUndefined();
    expect(placed(nearby)).toBe("in front");
  });

  it("can be called a hot star when Gaia's parallax puts it inside the Milky Way", () => {
    expect(
      extraSentence(
        star({
          kind: "G",
          parallax: 0.66,
          parallaxError: 0.03,
          temperature: 11_500,
        }),
      ),
    ).toBe("hot");
  });
});

describe("how Gaia saw a star's brightness change", () => {
  it("takes the summary's one extra sentence, even for a hot star", () => {
    const eclipsing = star({ temperature: 15_000, variable: "ECL" });
    expect(extraSentence(eclipsing)).toBe("brightness changes");
    expect(measurementsOf(eclipsing).variable).toMatch(/eclipsing/);
  });

  it("takes the summary's sentence even for an O star", () => {
    expect(
      extraSentence(star({ spectralType: "O7V", variable: "BE|GCAS|SDOR|WR" })),
    ).toBe("brightness changes");
  });

  it("describes each kind of change in its own words", () => {
    const sentences = ["ECL", "RS", "CEP", "YSO"].map(
      (variable) => said(star({ variable })).notable,
    );
    expect(new Set(sentences).size).toBe(sentences.length);
  });

  it("names a kind Gaia gives under several names at once", () => {
    const variable = measurementsOf(
      star({ variable: "DSCT|GDOR|SXPHE" }),
    ).variable;
    expect(variable).toBeDefined();
    expect(variable).not.toContain("DSCT");
  });

  it("says only that the brightness changed for a kind the panel doesn't know", () => {
    const unknown = star({ variable: "RCB" });
    expect(extraSentence(unknown)).toBe("brightness changes");
    expect(measurementsOf(unknown).variable).toBe("RCB");
  });

  it("describes a galaxy's bright center where the distance would be", () => {
    const center = star({ variable: "AGN" });
    expect(placed(center)).toBe("distance doesn't apply");
    expect(extraSentence(center)).toBeUndefined();
  });

  it("doesn't call a galaxy's bright center a hot star", () => {
    expect(
      extraSentence(star({ temperature: 12_000, variable: "AGN" })),
    ).toBeUndefined();
  });
});

describe("where a star is", () => {
  it("says how far it is in front of the photographed object", () => {
    const where = said(star({ ...wellMeasured })).where;
    expect(placed(star({ ...wellMeasured }))).toBe("in front");
    expect(where).toContain("1,520");
    expect(where).toContain("3,680");
  });

  it("rounds both distances as coarsely as the star's distance is uncertain", () => {
    const far = star(undefined, {
      likely: 7900,
      nearest: 6800,
      farthest: 9100,
    });
    expect(placed(far)).toBe("behind");
    expect(said(far).where).toContain("8,000");
    expect(said(far).where).toContain("3,000");
  });

  it("says it may be as far away as the object when its range includes the object", () => {
    expect(
      placed(star(undefined, { likely: 5000, nearest: 4600, farthest: 5700 })),
    ).toBe("as far as the object");
  });

  it("gives the kind of star SIMBAD lists it as, and none for a plain star", () => {
    expect(said(star({ kind: "Y*O" })).kind).toMatch(/^A young star/);
    expect(said(star({ kind: "*" })).kind).toBeUndefined();
  });
});

describe("how well a star's distance is known", () => {
  const far = { likely: 7900, nearest: 6800, farthest: 9100 };
  const near = { likely: 312, nearest: 310, farthest: 314 };
  const precisely = { parallax: 10.45, parallaxError: 0.02 };

  it("says Gaia measured it well, with the dashed line's range", () => {
    const measured = star({ ...wellMeasured });
    expect(distanceKnown(measured)).toBe("well");
    expect(said(measured).certainty).toContain("1,480");
    expect(said(measured).certainty).toContain("1,570");
  });

  it("writes a short dashed line's ends to the light-year", () => {
    const certainty = said(
      star(
        { parallax: 7.95, parallaxError: 0.15 },
        { likely: 410, nearest: 402, farthest: 417 },
      ),
    ).certainty;
    expect(certainty).toContain("402");
    expect(certainty).toContain("417");
  });

  it("says how closely Gaia measured a distance known very precisely", () => {
    expect(distanceKnown(star(precisely, near))).toBe("precisely");
    expect(said(star(precisely, near)).certainty).toMatch(/\b10\b/);
  });

  it("warns about a poor fit first, even for a distance known precisely", () => {
    expect(distanceKnown(star({ ...precisely, ruwe: 1.9 }, near))).toBe(
      "poor fit",
    );
  });

  it("calls a fit poor only above a RUWE of 1.4", () => {
    expect(distanceKnown(star({ ...wellMeasured, ruwe: 1.4 }))).toBe("well");
    expect(distanceKnown(star({ ...wellMeasured, ruwe: 1.41 }))).toBe(
      "poor fit",
    );
  });

  it("says Gaia measured it only roughly", () => {
    expect(
      distanceKnown(
        star(
          { parallax: 0.42, parallaxError: 0.09 },
          { likely: 2300, nearest: 1930, farthest: 2800 },
        ),
      ),
    ).toBe("roughly");
  });

  it("says Gaia could only just measure it", () => {
    expect(
      distanceKnown(
        star(
          { parallax: 0.15, parallaxError: 0.09 },
          { likely: 4100, nearest: 2900, farthest: 6300 },
        ),
      ),
    ).toBe("only just");
  });

  it("says the distance was estimated when Gaia couldn't measure it", () => {
    const estimated = star({ parallax: 0.05, parallaxError: 0.12 }, far);
    expect(distanceKnown(estimated)).toBe("estimated");
    expect(said(estimated).certainty).toContain("color and brightness");
  });

  it("leaves out color and brightness when the estimate didn't use them", () => {
    const fromParallax = star(
      { parallax: 0.05, parallaxError: 0.12, fromParallaxAlone: true },
      far,
    );
    expect(distanceKnown(fromParallax)).toBe("estimated");
    expect(said(fromParallax).certainty).not.toContain("color");
  });

  it("describes only the dashed line for an image without star details", () => {
    expect(distanceKnown(star(undefined, far))).toBe("range only");
  });
});

describe("roughly", () => {
  it("rounds to the nearest ten", () => {
    expect(roughly(2873)).toBe("2,870");
    expect(roughly(87)).toBe("90");
  });

  it("rounds to the nearest ten however small the uncertainty", () => {
    expect(roughly(2873, 4)).toBe("2,870");
  });

  it("rounds as coarsely as the uncertainty", () => {
    expect(roughly(2873, 150)).toBe("2,900");
    expect(roughly(12_345, 2500)).toBe("12,000");
  });

  it("never rounds past the number's own first digit", () => {
    expect(roughly(4300, 5000)).toBe("4,000");
    expect(roughly(4300, 50_000)).toBe("4,000");
  });

  it("rounds more finely when asked", () => {
    expect(roughly(87, 0, 1)).toBe("87");
    expect(roughly(2873, 0, 1)).toBe("2,873");
  });
});

describe("the details", () => {
  it("lists nothing for an image without star details", () => {
    expect(measurementsOf(star())).toEqual({});
  });

  it("links to SIMBAD only for a star SIMBAD lists", () => {
    const gaia = "3131777319158582272";
    expect(lookUp({ gaia })).toEqual({
      gaia: `https://vizier.cds.unistra.fr/viz-bin/VizieR-5?-source=I/355/gaiadr3&Source=${gaia}`,
      simbad: undefined,
    });
    expect(lookUp({ gaia, simbad: "HD 46150" }).simbad).toBe(
      `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=Gaia%20DR3%20${gaia}`,
    );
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
        "galaxy": "SIMBAD lists this not as a star but as a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
        "galaxyCenter": "Gaia’s measurements suggest this isn’t a star at all, but the bright center of a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
        "hot": "It’s a hot star, about twice as hot as the Sun at its surface.",
        "hotByType": "Its spectrum shows it’s one of the hottest kinds of star, about seven times as hot as the Sun at its surface.",
        "hotRange": "It’s a hot star, two to three times as hot as the Sun at its surface.",
        "inFront": "It’s about 1,520 light-years from Earth, 3,680 light-years in front of the Rosette Nebula.",
        "mayBeHot": "It may be a hot star, though Gaia’s two estimates of its temperature disagree.",
        "maybeGalaxy": "SIMBAD lists this as possibly not a star but a galaxy far beyond the Milky Way, in which case the distance shown for it doesn’t apply.",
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
          simbad: "TYC 154-2153-1",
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
          "simbad": "TYC 154-2153-1",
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
