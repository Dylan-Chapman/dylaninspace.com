import { describe, expect, it } from "vitest";
import { parseCsv, parseVizierTsv } from "./csv.ts";

describe("parseCsv", () => {
  it("reads each row as an object keyed by the header's columns", () => {
    const csv = "ra,dec\n98.6494,4.5014\n98.168,4.4147\n";
    expect(parseCsv(csv)).toEqual([
      { ra: 98.6494, dec: 4.5014 },
      { ra: 98.168, dec: 4.4147 },
    ]);
  });

  it("reads Windows line endings", () => {
    expect(parseCsv("ra,dec\r\n98.6494,4.5014\r\n")).toEqual([
      { ra: 98.6494, dec: 4.5014 },
    ]);
  });

  it("reads an empty value as null", () => {
    expect(parseCsv("teff_gspphot,ruwe\n,1.088")).toEqual([
      { teff_gspphot: null, ruwe: 1.088 },
    ]);
  });

  it("keeps Gaia's star numbers as text, since they're too long to keep exactly as numbers", () => {
    const [row] = parseCsv("source_id,ra\n3131243815503954304,98.6494");
    expect(row.source_id).toBe("3131243815503954304");
  });

  it("keeps both Gaia numbers and the leading zeros on stellar model flags", () => {
    expect(
      parseCsv(
        "source_id,dr3_source_id,flags_flame\n3131243815503954304,3131243815503954305,0010",
      ),
    ).toEqual([
      {
        source_id: "3131243815503954304",
        dr3_source_id: "3131243815503954305",
        flags_flame: "0010",
      },
    ]);
  });

  it("keeps a word that isn't a number as text", () => {
    expect(parseCsv("best_class_name\nECL")).toEqual([
      { best_class_name: "ECL" },
    ]);
  });

  it("keeps a quoted field as text, even when it looks like a number", () => {
    expect(parseCsv('main_id,nbref\n"2244",4')).toEqual([
      { main_id: "2244", nbref: 4 },
    ]);
  });

  it("keeps an empty quoted field as empty text, not null", () => {
    expect(parseCsv('main_id,sp_type\n"HD 46150",""')).toEqual([
      { main_id: "HD 46150", sp_type: "" },
    ]);
  });

  it("reads commas and doubled quotes inside a quoted field", () => {
    const csv = 'main_id,otype\n"NAME Rosette, ""the"" nebula","Cl*"';
    expect(parseCsv(csv)).toEqual([
      { main_id: 'NAME Rosette, "the" nebula', otype: "Cl*" },
    ]);
  });
});

describe("parseVizierTsv", () => {
  const answer = [
    "#",
    "#   VizieR Astronomical Server vizier.cfa.harvard.edu",
    "#Column\tSh2\t(I4)\t[1/313]+ Sharpless HII catalog number",
    "",
    "Sh2\tDiam\tForm",
    " \tarcmin\t ",
    "----\t----\t-",
    " 220\t 320\t3",
    " 275\t 100\t",
    "",
  ].join("\n");

  it("reads each row after the units and dashes as an object keyed by the columns", () => {
    expect(parseVizierTsv(answer)).toEqual([
      { Sh2: 220, Diam: 320, Form: 3 },
      { Sh2: 275, Diam: 100, Form: null },
    ]);
  });

  it("keeps the full Gaia identifier in VizieR's Source column", () => {
    expect(
      parseVizierTsv("Source\tmass50\n----\t----\n 3131243815503954305\t1.2"),
    ).toEqual([{ Source: "3131243815503954305", mass50: 1.2 }]);
  });

  it("reads the first row when no column has units, so the units line is blank", () => {
    expect(
      parseVizierTsv("Sh2\tForm\n \t \n----\t-\n 220\t3\n 275\t1\n"),
    ).toEqual([
      { Sh2: 220, Form: 3 },
      { Sh2: 275, Form: 1 },
    ]);
  });

  it("reads an answer with no rows as none", () => {
    expect(
      parseVizierTsv("#Comment\n\nSh2\tDiam\n \tarcmin\n----\t----\n"),
    ).toEqual([]);
  });
});
