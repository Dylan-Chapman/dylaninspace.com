import { describe, expect, it } from "vitest";
import type { PlateSolve } from "../../src/utils/stars.ts";
import { fieldQuery, suggestions, type FieldRow } from "./field.ts";

// North up and east to the left, a thousandth of a degree to a pixel, with
// the reference point in the middle of a photograph 2000 by 1500 pixels.
const northUp: PlateSolve = {
  CRPIX1: 1000,
  CRPIX2: 750,
  CRVAL1: 210,
  CRVAL2: 54,
  CD1_1: -0.001,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -0.001,
};

const row = (main_id: string, id: string, ra = 210, dec = 54, size = 3) => ({
  main_id,
  id,
  ra,
  dec,
  galdim_majaxis: size,
});

describe("asking SIMBAD for the objects in a photograph", () => {
  it("asks for a circle around the middle that takes in the corners", () => {
    // Half the diagonal of 2000 by 1500 pixels is 1250 pixels, or 1.25°,
    // and a little more.
    expect(fieldQuery(northUp, 2000, 1500)).toContain(
      "CIRCLE('ICRS', 210.00000, 54.00000, 1.3125)",
    );
  });

  it("asks only for objects with a name people know", () => {
    expect(fieldQuery(northUp, 2000, 1500)).toContain(
      "i.id LIKE 'NGC %' OR i.id LIKE 'IC %'",
    );
  });
});

describe("the objects suggested for the entry's list", () => {
  it("calls each by its name in the best-known catalog", () => {
    const rows: FieldRow[] = [
      row("M 101", "UGC  8981"),
      row("M 101", "NGC  5457"),
      row("M 101", "M 101"),
    ];
    expect(suggestions(rows, northUp, 2000, 1500, [])).toEqual([
      { name: "M 101", size: 3, x: 1000, y: 750 },
    ]);
  });

  it("leaves out objects the entry already lists, by their main names", () => {
    const rows = [row("NGC  5474", "NGC  5474")];
    expect(suggestions(rows, northUp, 2000, 1500, ["NGC  5474"])).toEqual([]);
  });

  it("leaves out objects in the circle but past the photograph's edges", () => {
    // 1.1° north is past the top edge, though within the circle.
    const rows = [row("NGC  5485", "NGC  5485", 210, 55.1)];
    expect(suggestions(rows, northUp, 2000, 1500, [])).toEqual([]);
  });

  it("lists the largest first", () => {
    const rows = [
      row("NGC  5477", "NGC  5477", 210, 54, 1.2),
      row("NGC  5474", "NGC  5474", 210, 54, 3.4),
    ];
    expect(
      suggestions(rows, northUp, 2000, 1500, []).map(({ name }) => name),
    ).toEqual(["NGC 5474", "NGC 5477"]);
  });
});
