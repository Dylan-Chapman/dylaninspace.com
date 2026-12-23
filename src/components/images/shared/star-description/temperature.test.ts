import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { temperatureOfType } from "./temperature";
import {
  extraSentence,
  said,
  star,
  temperatureIn,
  temperatureOf,
} from "./test-helpers";

it("rounds the difference from the Sun and skips wide ranges and hot spectral types", () => {
  expect(said(star({ temperature: 3800 })).notable).toContain("2,000");
  expect(
    said(star({ temperature: 3800, temperatureRange: [3200, 4700] })).notable,
  ).toBeUndefined();
  expect(
    said(star({ temperature: 3800, spectralType: "B2" })).notable,
  ).toBeUndefined();
});

it.each([3800, 5850, 12_000])(
  "keeps %i K in the details without comparing it when bounds are missing",
  (temperature) => {
    const source = star({ temperature, temperatureRange: null });
    expect(said(source).notable).toBeUndefined();
    expect(temperatureIn(source)).toContain(
      temperature.toLocaleString("en-US"),
    );
  },
);

it("doesn't compare a nova's surface with the Sun's, since its light isn't from one star", () => {
  const nova = star({ kind: "No*", temperature: 5670 });
  expect(said(nova).notable).toBeUndefined();
  expect(temperatureIn(nova)).toContain("5,670");
});

it("keeps missing bounds with the selected fit when both temperatures are identical", () => {
  const fits = {
    temperature: 5800,
    hotStarTemperature: 5800,
    hotStarTemperatureRange: null,
  };
  expect(temperatureOf(fits)).toEqual({
    kelvin: 5800,
    fromHotFit: true,
    range: null,
  });
  expect(temperatureOf({ ...fits, hotStarTemperature: undefined })).toEqual({
    kelvin: 5800,
    fromHotFit: false,
    range: undefined,
  });
});

it("respects the hot fit’s uncertainty even when the two estimates agree", () => {
  const fits = { temperature: 9500, hotStarTemperature: 11_000 };
  expect(
    said(star({ ...fits, hotStarTemperatureRange: null })).notable,
  ).toBeUndefined();
  expect(
    said(star({ ...fits, hotStarTemperatureRange: [9000, 13000] })).notable,
  ).toBeUndefined();
  expect(extraSentence(star({ ...fits, temperatureRange: null }))).toBe("hot");
});

describe("a temperature Gaia gives as one number", () => {
  it("takes the hot-star fit when the two fits agree", () => {
    expect(
      temperatureOf({ temperature: 9000, hotStarTemperature: 10_500 }),
    ).toMatchObject({ kelvin: 10_500 });
    expect(
      extraSentence(star({ temperature: 9000, hotStarTemperature: 10_500 })),
    ).toBe("hot");
  });

  it("counts fits a third apart as agreeing", () => {
    expect(
      temperatureOf({ temperature: 9000, hotStarTemperature: 12_000 }),
    ).toMatchObject({ kelvin: 12_000 });
  });

  it("gives the only fit when its range is narrow", () => {
    expect(temperatureOf({ temperature: 5850 })).toMatchObject({
      kelvin: 5850,
    });
    expect(temperatureIn(star({ temperature: 5850 }))).toContain("5,850");
    expect(extraSentence(star({ temperature: 5850 }))).toBe("solar");
  });

  it("calls a star hot from a single fit of at least 10,000 K", () => {
    expect(extraSentence(star({ temperature: 10_000 }))).toBe("hot");
    expect(extraSentence(star({ temperature: 9900 }))).toBeUndefined();
  });

  it("takes the hot-star fit when the star is hot by both fits, even though they disagree", () => {
    const hotEitherWay = { temperature: 11_200, hotStarTemperature: 19_800 };
    expect(temperatureOf(hotEitherWay)).toMatchObject({ kelvin: 19_800 });
    expect(extraSentence(star(hotEitherWay))).toBe("hot");
  });

  it("takes the hot-star fit for a star SIMBAD lists as type B, even though the fits disagree", () => {
    const typeB = {
      temperature: 7400,
      hotStarTemperature: 22_500,
      spectralType: "B1V",
    };
    expect(temperatureOf(typeB)).toMatchObject({ kelvin: 22_500 });
    expect(extraSentence(star(typeB))).toBe("hot");
  });

  it("takes the hot-star fit for a star SIMBAD lists only as type OB", () => {
    const typeOB = {
      temperature: 8100,
      hotStarTemperature: 27_000,
      spectralType: "OB",
    };
    expect(temperatureOf(typeOB)).toMatchObject({ kelvin: 27_000 });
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
    expect(temperatureOf(uncertain)).toEqual({
      kelvin: 9400,
      range: [7100, 12_600],
      fromHotFit: false,
    });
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
    ).toEqual({ kelvin: 21_000, range: [15_000, 29_000], fromHotFit: true });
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
    expect(measurementsOf(hd46150).spectralType).toContain("O5V((f))z");
  });

  it("uses the spectrum even when an O star varies", () => {
    const eclipsing = star({
      temperature: 9800,
      hotStarTemperature: 31_000,
      spectralType: "O8V",
      variable: "ECL",
    });
    expect(temperatureIn(eclipsing)).toBeUndefined();
    expect(said(eclipsing).notable).toContain("spectrum");
    expect(said(eclipsing).notable).toContain("dims regularly");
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
