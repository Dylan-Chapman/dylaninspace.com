import { describe, expect, it } from "vitest";
import {
  describeExtent,
  describeShape,
  describeSize,
  formatLightYears,
  isLargerThanThePhotograph,
  lightYearsAcross,
  catalogName,
  readableName,
  recordHref,
  withSharplessName,
  roundRoughly,
  SHARPLESS_BIBCODE,
  type CatalogSize,
} from "./object-size";
import { SIMBAD_HOSTS, VIZIER_HOSTS } from "./archive-hosts";

describe("an object's apparent shape", () => {
  it("compares the axes from three to one and rounds only after comparing", () => {
    expect(describeShape({ major: 2.99, minor: 1 })).toBeUndefined();
    expect(describeShape({ major: 3, minor: 1 })).toContain("three times");
    expect(describeShape({ major: 7.2, minor: 2 })).toContain("four times");
  });
  it("skips an unknown width", () => {
    expect(describeShape({ major: 4 })).toBeUndefined();
  });
});

const pinwheel: CatalogSize = {
  major: 21.88,
  minor: 20.89,
  catalog: "simbad",
  object: "M 101",
  bibcode: "2003A&A...412...45P",
};
const rosette: CatalogSize = {
  major: 100,
  catalog: "sharpless",
  sharpless: 275,
  bibcode: SHARPLESS_BIBCODE,
};

describe("turning an angle on the sky into light-years", () => {
  it("spans about 134 light-years for 100′ at 4,600 light-years", () => {
    expect(lightYearsAcross(100, 4600)).toBeCloseTo(133.8, 1);
  });

  it("grows in step with the distance", () => {
    expect(lightYearsAcross(21.88, 21_000_000)).toBeCloseTo(
      1000 * lightYearsAcross(21.88, 21_000),
      6,
    );
  });
});

describe("rounding a size", () => {
  it.each([
    [93.1, 90],
    [96, 100],
    [133.8, 130],
    [195, 200],
    [133_700, 130_000],
    [170_000, 170_000],
    [420, 400],
    [0.83, 0.8],
    [0.15, 0.15],
  ])("rounds %s to %s", (value, rounded) => {
    expect(roundRoughly(value)).toBe(rounded);
  });
});

describe("writing light-years", () => {
  it.each([
    [1, "one light-year"],
    [9, "nine light-years"],
    [0.8, "0.8 light-years"],
    [4600, "4,600 light-years"],
    [130_000, "130,000 light-years"],
    [1_000_000, "a million light-years"],
    [2_500_000, "2.5 million light-years"],
    [21_000_000, "21 million light-years"],
  ])("writes %s as %s", (value, written) => {
    expect(formatLightYears(value)).toBe(written);
  });
});

describe("the size line", () => {
  it("gives the size and the distance it was worked out at", () => {
    expect(describeSize(rosette, 4600)).toMatchInlineSnapshot(
      `"About 130 light-years at its widest, 4,600 light-years away"`,
    );
  });

  it("measures a galaxy in millions of light-years away", () => {
    expect(describeSize(pinwheel, 21_000_000)).toBe(
      "About 130,000 light-years across, 21 million light-years away",
    );
  });

  it("measures something long and thin from end to end", () => {
    const thin = { ...pinwheel, major: 20, minor: 8 };
    expect(describeSize(thin, 1000)).toContain("from end to end");
  });

  it("measures something with only one extent in the catalog at its widest", () => {
    expect(describeSize({ ...rosette, major: 320 }, 1000)).toContain(
      "90 light-years at its widest",
    );
  });
});

describe("the size on the sky", () => {
  it.each([
    [{ major: 21.88, minor: 20.89 }, "21.88′ by 20.89′"],
    [{ major: 3.4 }, "3.4′"],
    [{ major: 100 }, "100′ (about 1.7°)"],
    [{ major: 320 }, "320′ (about 5.3°)"],
    [{ major: 3.44165, minor: 3.22758 }, "3.44′ by 3.23′"],
  ])("writes %o as %s", (extent, written) => {
    expect(describeExtent({ ...rosette, ...extent })).toBe(written);
  });
});

describe("comparing the size with the photograph", () => {
  it("finds a nebula larger than the photograph's longest side", () => {
    expect(isLargerThanThePhotograph(rosette, 1.56, 1.18)).toBe(true);
  });

  it("finds a galaxy that fits inside the photograph", () => {
    expect(isLargerThanThePhotograph(pinwheel, 1.56, 1.17)).toBe(false);
  });
});

it("writes SIMBAD's names as a reader would", () => {
  expect(readableName("NGC  5474")).toBe("NGC 5474");
  expect(readableName("NAME Rosette Nebula")).toBe("Rosette Nebula");
});

describe("the name the catalog lists the object under", () => {
  it.each([
    [pinwheel, "M 101"],
    [{ ...pinwheel, object: "NGC  1499" }, "NGC 1499"],
    [{ ...pinwheel, object: "NAME Rosette Nebula" }, "Rosette Nebula"],
    [rosette, "Sh2-275"],
  ])("calls %o %s", (size, name) => {
    expect(catalogName(size)).toBe(name);
  });
});

describe("the catalog's record of the object", () => {
  it("links to the object's page in SIMBAD", () => {
    expect(recordHref(pinwheel)).toBe(
      `${SIMBAD_HOSTS[0]}/simbad/sim-id?Ident=M%20101`,
    );
  });

  it("links to the cloud's row of the Sharpless catalog in VizieR", () => {
    expect(recordHref(rosette)).toBe(
      `${VIZIER_HOSTS[0]}/viz-bin/VizieR-5?-source=VII/20/catalog&Sh2=275`,
    );
  });
});

describe("the names shown for an object", () => {
  it("adds its Sharpless name after the names its entry gives", () => {
    expect(withSharplessName(["NGC 2237", "Caldwell 49"], rosette)).toEqual([
      "NGC 2237",
      "Caldwell 49",
      "Sh2-275",
    ]);
  });

  it("adds it for an object whose size comes from SIMBAD, too", () => {
    expect(
      withSharplessName(["NGC 7000"], { ...pinwheel, sharpless: 117 }),
    ).toEqual(["NGC 7000", "Sh2-117"]);
  });

  it.each(["Sh2-275", "Sh 2-275", "SH2 275", "Sharpless 275"])(
    "leaves names that already include %s",
    (name) => {
      expect(withSharplessName(["NGC 2237", name], rosette)).toEqual([
        "NGC 2237",
        name,
      ]);
    },
  );

  it("doesn't take another cloud's number for this one", () => {
    expect(withSharplessName(["Sh2-2750"], rosette)).toEqual([
      "Sh2-2750",
      "Sh2-275",
    ]);
  });

  it("adds nothing for an object without a Sharpless name, or without a size", () => {
    expect(withSharplessName(["M101"], pinwheel)).toEqual(["M101"]);
    expect(withSharplessName(["M101"], undefined)).toEqual(["M101"]);
  });
});
