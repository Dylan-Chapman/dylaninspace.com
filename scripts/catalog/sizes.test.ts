import { describe, expect, it } from "vitest";
import {
  placeOnTheSky,
  sharplessNumber,
  simbadSharplessName,
  sharplessQuery,
  sharplessSize,
  simbadSize,
  simbadSizeQuery,
  type SimbadSizeRow,
} from "./sizes.ts";

const pinwheel: SimbadSizeRow = {
  main_id: "M 101",
  ra: 210.80242,
  dec: 54.34875,
  galdim_majaxis: 21.88,
  galdim_minaxis: 20.89,
  galdim_angle: null,
  galdim_bibcode: "2003A&A...412...45P",
  sharpless: null,
};
const rosette: SimbadSizeRow = {
  main_id: "NAME Rosette Nebula",
  ra: 97.979,
  dec: 4.94,
  galdim_majaxis: null,
  galdim_minaxis: null,
  galdim_angle: null,
  galdim_bibcode: null,
  sharpless: "SH  2-275",
};

describe("asking SIMBAD for a size", () => {
  it("looks the object up by the name given", () => {
    expect(simbadSizeQuery("M 101")).toContain("WHERE i.id = 'M 101'");
  });

  it("doubles a quote in the name, so it stays inside the query's text", () => {
    expect(simbadSizeQuery("NAME Barnard's Loop")).toContain(
      "'NAME Barnard''s Loop'",
    );
  });
});

describe("reading SIMBAD's size", () => {
  it("takes both extents and the paper they come from", () => {
    expect(simbadSize(pinwheel)).toEqual({
      major: 21.88,
      minor: 20.89,
      catalog: "simbad",
      object: "M 101",
      bibcode: "2003A&A...412...45P",
    });
  });

  it("leaves out an extent across that SIMBAD doesn't list", () => {
    expect(
      simbadSize({ ...pinwheel, galdim_minaxis: null }),
    ).not.toHaveProperty("minor");
  });

  it("keeps the object's Sharpless number when it has one", () => {
    expect(simbadSize({ ...pinwheel, sharpless: "SH  2-117" })).toHaveProperty(
      "sharpless",
      117,
    );
  });

  it("finds no size when SIMBAD lists none, as for the Rosette", () => {
    expect(simbadSize(rosette)).toBeUndefined();
  });
});

describe("reading where SIMBAD puts the object", () => {
  it("takes its right ascension and declination", () => {
    expect(placeOnTheSky(pinwheel)).toEqual({ ra: 210.80242, dec: 54.34875 });
  });

  it("adds the angle of its longest extent when SIMBAD lists one", () => {
    expect(placeOnTheSky({ ...pinwheel, galdim_angle: 60 })).toHaveProperty(
      "angle",
      60,
    );
  });
});

describe("finding the Sharpless catalog's size instead", () => {
  it("reads the number from SIMBAD's Sharpless name", () => {
    expect(sharplessNumber("SH  2-275")).toBe(275);
  });

  it("writes a cloud's name as SIMBAD does, so it reads back", () => {
    expect(simbadSharplessName(229)).toBe("SH  2-229");
    expect(sharplessNumber(simbadSharplessName(229))).toBe(229);
  });

  it("finds no number in a name from another catalog", () => {
    expect(sharplessNumber("LBN   949")).toBeUndefined();
  });

  it("asks the Sharpless catalog for that cloud's widest extent", () => {
    expect(sharplessQuery(275)).toBe(
      "-source=VII/20/catalog&Sh2=275&-out=Sh2,Diam",
    );
  });

  it("takes the widest extent as the only one", () => {
    expect(sharplessSize({ Sh2: 275, Diam: 100 })).toEqual({
      major: 100,
      catalog: "sharpless",
      sharpless: 275,
      bibcode: "1959ApJS....4..257S",
    });
  });
});
