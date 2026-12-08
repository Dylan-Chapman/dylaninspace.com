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
const summaryOf = (chosen: ChosenStar) => {
  const { kind, where, notable } = describeStar(chosen, rosette);
  return { kind, where: plain(where), notable };
};
const certaintyOf = (chosen: ChosenStar) =>
  plain(describeStar(chosen, rosette).certainty);
const temperatureIn = (chosen: ChosenStar) =>
  measurementsOf(chosen).temperature;

describe("a temperature Gaia gives as one number", () => {
  it("takes the hot-star fit when the two fits agree", () => {
    const agreeing = star({ temperature: 9000, hotStarTemperature: 10_500 });
    expect(temperatureIn(agreeing)).toBe("10,500 K");
    expect(summaryOf(agreeing).notable).toBe(
      "It’s a hot star, about twice as hot as the Sun at its surface.",
    );
  });

  it("counts fits a third apart as agreeing", () => {
    expect(
      gaiaTemperature({
        gaia: "1",
        temperature: 9000,
        hotStarTemperature: 12_000,
      }),
    ).toEqual({ kelvin: 12_000 });
  });

  it("gives the only fit when its range is narrow", () => {
    const sunlike = star({ temperature: 5850 });
    expect(temperatureIn(sunlike)).toBe("5,850 K");
    expect(summaryOf(sunlike).notable).toBeUndefined();
  });

  it("calls a star hot from a single fit of at least 10,000 K", () => {
    expect(summaryOf(star({ temperature: 12_400 })).notable).toBe(
      "It’s a hot star, about twice as hot as the Sun at its surface.",
    );
    expect(summaryOf(star({ temperature: 9900 })).notable).toBeUndefined();
  });

  it("takes the hot-star fit when the star is hot by both fits, even though they disagree", () => {
    const hotEitherWay = star({
      temperature: 11_200,
      hotStarTemperature: 19_800,
    });
    expect(temperatureIn(hotEitherWay)).toBe("19,800 K");
    expect(summaryOf(hotEitherWay).notable).toBe(
      "It’s a hot star, about three times as hot as the Sun at its surface.",
    );
  });

  it("takes the hot-star fit for a star SIMBAD lists as type B, even though the fits disagree", () => {
    const typeB = star({
      temperature: 7400,
      hotStarTemperature: 22_500,
      spectralType: "B1V",
    });
    expect(temperatureIn(typeB)).toBe("22,500 K");
    expect(summaryOf(typeB).notable).toBe(
      "It’s a hot star, about four times as hot as the Sun at its surface.",
    );
  });

  it("takes the hot-star fit for a star SIMBAD lists only as type OB", () => {
    const typeOB = star({
      temperature: 8100,
      hotStarTemperature: 27_000,
      spectralType: "OB",
    });
    expect(temperatureIn(typeOB)).toBe("27,000 K");
    expect(summaryOf(typeOB).notable).toBe(
      "It’s a hot star, about five times as hot as the Sun at its surface.",
    );
  });
});

describe("a temperature Gaia's fits disagree on", () => {
  // Dust in front of a hot star can make it look like a cooler one to the
  // general fit.
  const reddened = star({
    temperature: 7300,
    hotStarTemperature: 14_600,
    spectralType: "A2",
  });

  it("gives both fits in the details, saying they disagree", () => {
    expect(temperatureIn(reddened)).toBe(
      "7,300 K or 14,600 K (two estimates that disagree)",
    );
  });

  it("says in the summary that the star may be hot", () => {
    expect(summaryOf(reddened).notable).toBe(
      "It may be a hot star, though Gaia’s two estimates of its temperature disagree.",
    );
  });

  it("says nothing about heat in the summary when neither fit is hot", () => {
    const cool = star({ temperature: 4900, hotStarTemperature: 7000 });
    expect(temperatureIn(cool)).toBe(
      "4,900 K or 7,000 K (two estimates that disagree)",
    );
    expect(summaryOf(cool).notable).toBeUndefined();
  });
});

describe("a temperature Gaia gives only to a wide range", () => {
  it("gives the range in the details", () => {
    const uncertain = star({
      temperature: 9400,
      temperatureRange: [7100, 12_600],
    });
    expect(temperatureIn(uncertain)).toBe("7,100–12,600 K");
  });

  it("calls a star hot only when all of its range is", () => {
    expect(
      summaryOf(star({ temperature: 9400, temperatureRange: [7100, 12_600] }))
        .notable,
    ).toBeUndefined();
    expect(
      summaryOf(
        star({ temperature: 13_000, temperatureRange: [10_400, 16_200] }),
      ).notable,
    ).toBe(
      "It’s a hot star, two to three times as hot as the Sun at its surface.",
    );
  });

  it("gives the hot-star fit's range when that fit is taken", () => {
    const hotEitherWay = star({
      temperature: 12_000,
      hotStarTemperature: 21_000,
      hotStarTemperatureRange: [15_000, 29_000],
    });
    expect(temperatureIn(hotEitherWay)).toBe("15,000–29,000 K");
    expect(summaryOf(hotEitherWay).notable).toBe(
      "It’s a hot star, three to five times as hot as the Sun at its surface.",
    );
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
    expect(summaryOf(hd46150).notable).toBe(
      "Its spectrum shows it’s one of the hottest kinds of star, about seven times as hot as the Sun at its surface.",
    );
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
    expect(temperatureIn(eclipsing)).toBe("31,000 K");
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

  it("is described as a galaxy far beyond the Milky Way", () => {
    const galaxy = summaryOf(star({ kind: "G", ...unmeasured }));
    expect(galaxy.kind).toBe("A galaxy");
    expect(galaxy.where).toBe(
      "SIMBAD lists this not as a star but as a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
    );
  });

  it("is described as possibly a galaxy when SIMBAD isn't sure", () => {
    const galaxy = summaryOf(star({ kind: "G?", ...unmeasured }));
    expect(galaxy.kind).toBe("Possibly a galaxy");
    expect(galaxy.where).toBe(
      "SIMBAD lists this as possibly not a star but a galaxy far beyond the Milky Way, in which case the distance shown for it doesn’t apply.",
    );
  });

  it("is described as a galaxy when Gaia measured no parallax at all", () => {
    expect(summaryOf(star({ kind: "QSO" })).where).toBe(
      "SIMBAD lists this not as a star but as a galaxy’s bright center far beyond the Milky Way, so the distance shown for it doesn’t apply.",
    );
  });

  // Bug: the summary says it isn't a star, then calls it a hot star.
  it.fails("isn't called a hot star", () => {
    expect(
      summaryOf(star({ kind: "G", ...unmeasured, temperature: 11_500 }))
        .notable,
    ).toBeUndefined();
  });

  it("is described as a star when Gaia's parallax puts it inside the Milky Way", () => {
    const nearby = summaryOf(
      star({ kind: "G", parallax: 0.66, parallaxError: 0.03 }),
    );
    expect(nearby.kind).toBeUndefined();
    expect(nearby.where).toBe(
      "It’s about 1,520 light-years from Earth, 3,680 light-years in front of the Rosette Nebula.",
    );
  });
});

describe("how Gaia saw a star's brightness change", () => {
  it("takes the summary's one extra sentence, even for a hot star", () => {
    const eclipsing = star({ temperature: 15_000, variable: "ECL" });
    expect(summaryOf(eclipsing).notable).toBe(
      "Gaia saw it dim at regular intervals, as a pair of stars does when one passes in front of the other.",
    );
    expect(measurementsOf(eclipsing).variable).toBe("an eclipsing pair");
  });

  it("takes the summary's sentence even for an O star", () => {
    expect(
      summaryOf(star({ spectralType: "O7V", variable: "BE|GCAS|SDOR|WR" }))
        .notable,
    ).toBe(
      "Gaia saw its brightness change unevenly, as a hot, heavy star’s does when it throws off gas.",
    );
  });

  it("names a kind Gaia gives under several names at once", () => {
    expect(measurementsOf(star({ variable: "DSCT|GDOR|SXPHE" })).variable).toBe(
      "a gently pulsing star",
    );
  });

  it("says only that the brightness changed for a kind the panel doesn't know", () => {
    const unknown = star({ variable: "RCB" });
    expect(summaryOf(unknown).notable).toBe(
      "Gaia saw its brightness change over time.",
    );
    expect(measurementsOf(unknown).variable).toBe("RCB");
  });

  it("describes a galaxy's bright center where the distance would be", () => {
    expect(summaryOf(star({ variable: "AGN" })).where).toBe(
      "Gaia’s measurements suggest this isn’t a star at all, but the bright center of a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
    );
    expect(measurementsOf(star({ variable: "AGN" })).variable).toBe(
      "a galaxy’s bright center",
    );
  });

  // Bug: the summary says it isn't a star, then calls it a hot star.
  it.fails("doesn't call a galaxy's bright center a hot star", () => {
    expect(
      summaryOf(star({ temperature: 12_000, variable: "AGN" })).notable,
    ).toBeUndefined();
  });
});

describe("where a star is", () => {
  it("says how far it is in front of the photographed object", () => {
    expect(summaryOf(star({ ...wellMeasured })).where).toBe(
      "It’s about 1,520 light-years from Earth, 3,680 light-years in front of the Rosette Nebula.",
    );
  });

  it("rounds both distances as coarsely as the star's distance is uncertain", () => {
    expect(
      summaryOf(
        star(undefined, { likely: 7900, nearest: 6800, farthest: 9100 }),
      ).where,
    ).toBe(
      "It’s about 8,000 light-years from Earth, 3,000 light-years behind the Rosette Nebula.",
    );
  });

  it("says it may be as far away as the object when its range includes the object", () => {
    expect(
      summaryOf(
        star(undefined, { likely: 5000, nearest: 4600, farthest: 5700 }),
      ).where,
    ).toBe(
      "It’s about 5,000 light-years from Earth, perhaps as far away as the Rosette Nebula itself.",
    );
  });

  it("gives the kind of star SIMBAD lists it as, and none for a plain star", () => {
    expect(summaryOf(star({ kind: "Y*O" })).kind).toBe("A young star");
    expect(summaryOf(star({ kind: "*" })).kind).toBeUndefined();
  });
});

describe("how well a star's distance is known", () => {
  const far = { likely: 7900, nearest: 6800, farthest: 9100 };

  it("says Gaia measured it well, with the dashed line's range", () => {
    expect(certaintyOf(star({ ...wellMeasured }))).toBe(
      "Gaia measured its distance well: the dashed line shows it’s between 1,480 and 1,570 light-years away.",
    );
  });

  it("writes a short dashed line's ends to the light-year", () => {
    expect(
      certaintyOf(
        star(
          { parallax: 7.95, parallaxError: 0.15 },
          { likely: 410, nearest: 402, farthest: 417 },
        ),
      ),
    ).toBe(
      "Gaia measured its distance well: the dashed line shows it’s between 402 and 417 light-years away.",
    );
  });

  it("says how closely Gaia measured a distance known very precisely", () => {
    expect(
      certaintyOf(
        star(
          { parallax: 10.45, parallaxError: 0.02 },
          { likely: 312, nearest: 310, farthest: 314 },
        ),
      ),
    ).toBe("Gaia measured its distance to within about 10 light-years.");
  });

  it("warns about a poor fit first, even for a distance known precisely", () => {
    expect(
      certaintyOf(
        star(
          { parallax: 10.45, parallaxError: 0.02, ruwe: 1.9 },
          { likely: 312, nearest: 310, farthest: 314 },
        ),
      ),
    ).toBe(
      "The dashed line runs from 310 to 314 light-years, but Gaia’s measurements of it don’t fit a single star well, often a sign of a close companion, so its distance may be even less certain than that.",
    );
  });

  it("says Gaia measured it only roughly", () => {
    expect(
      certaintyOf(
        star(
          { parallax: 0.42, parallaxError: 0.09 },
          { likely: 2300, nearest: 1930, farthest: 2800 },
        ),
      ),
    ).toBe(
      "Gaia measured its distance only roughly, so the dashed line runs from 1,900 to 2,800 light-years.",
    );
  });

  it("says Gaia could only just measure it", () => {
    expect(
      certaintyOf(
        star(
          { parallax: 0.15, parallaxError: 0.09 },
          { likely: 4100, nearest: 2900, farthest: 6300 },
        ),
      ),
    ).toBe(
      "Gaia could only just measure its distance, so the dashed line runs all the way from 3,000 to 6,000 light-years.",
    );
  });

  it("says what the distance was estimated from when Gaia couldn't measure it", () => {
    expect(
      certaintyOf(star({ parallax: 0.05, parallaxError: 0.12 }, far)),
    ).toBe(
      "It’s too far or too faint for Gaia to measure its distance directly, so the dashed line, from 7,000 to 9,000 light-years, is an estimate from its color and brightness, and from how stars are usually spread in this direction.",
    );
    expect(
      certaintyOf(
        star(
          { parallax: 0.05, parallaxError: 0.12, fromParallaxAlone: true },
          far,
        ),
      ),
    ).toBe(
      "It’s too far or too faint for Gaia to measure its distance directly, so the dashed line, from 7,000 to 9,000 light-years, is an estimate from how stars are usually spread in this direction.",
    );
  });

  it("describes only the dashed line for an image without star details", () => {
    expect(certaintyOf(star(undefined, far))).toBe(
      "The dashed line shows the uncertainty in its distance: between 7,000 and 9,000 light-years away.",
    );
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
  it("writes out Gaia's measurements", () => {
    const measured = measurementsOf(
      star({ ...wellMeasured, ruwe: 1.02, papers: 1 }),
    );
    expect(measured.gaia).toBe("3131777319158582272");
    expect(measured.brightness).toBe("magnitude 11.4");
    expect(measured.parallax).toBe("2.140 ± 0.031 mas");
    expect(measured.fit).toBe("good (RUWE 1.02)");
    expect(measured.papers).toBe("1 paper");
  });

  it("calls a fit above 1.4 poor", () => {
    expect(measurementsOf(star({ ruwe: 2.31 })).fit).toBe("poor (RUWE 2.31)");
  });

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
