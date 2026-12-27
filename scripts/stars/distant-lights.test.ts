import { describe, expect, it } from "vitest";
import type { PlateSolve } from "../../src/utils/stars.ts";
import { distantLights } from "./distant-lights.ts";
import type { RgbImage } from "./photographed-star.ts";
import type { SimbadRow } from "./queries.ts";

// North up and east to the left, a thousandth of a degree to a pixel, with
// the reference point in the middle of a photograph 40 by 40 pixels.
const solve: PlateSolve = {
  CRPIX1: 20,
  CRPIX2: 20,
  CRVAL1: 210,
  CRVAL2: 54,
  CD1_1: -0.001,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -0.001,
};

// Sky at 20, with the pixel at the middle this much brighter.
function photograph(light: number): RgbImage {
  const data = new Uint8Array(40 * 40 * 3).fill(20);
  data.fill(20 + light, (20 * 40 + 20) * 3, (20 * 40 + 21) * 3);
  return { data, info: { width: 40, height: 40 } };
}

const quasar = {
  source_id: "1",
  ra: 210,
  dec: 54,
  phot_g_mean_mag: 18.984,
  bp_rp: 0.561,
  best_class_name: "AGN",
  classprob_dsc_combmod_quasar: 0.99,
  parallax: 0,
  parallax_error: 0.2,
  pmra: 0,
  pmra_error: 0.2,
  pmdec: 0,
  pmdec_error: 0.2,
};
const unclassed = {
  ...quasar,
  best_class_name: null,
  classprob_dsc_combmod_quasar: null,
};
const listedAs = (otype: string): SimbadRow[] => [
  { id: "Gaia DR3 1", main_id: "QSO 1", otype, sp_type: null, nbref: 1 },
];
const lights = (
  row: typeof quasar | typeof unclassed,
  { simbad = [] as SimbadRow[], light = 48, left = 0 } = {},
) =>
  distantLights([row], simbad, solve, photograph(light), photograph(left), {
    inFrontOfAGalaxy: false,
  });

describe("the points of light beyond our galaxy", () => {
  it("have the place, brightness and color Gaia measured", () => {
    expect(lights(quasar)).toEqual([
      { x: 20, y: 20, magnitude: 18.98, color: 0.56 },
    ]);
  });

  it("include one that only SIMBAD calls a quasar", () => {
    expect(lights(unclassed)).toEqual([]);
    expect(lights(unclassed, { simbad: listedAs("QSO") })).toHaveLength(1);
  });

  it("leave out one SIMBAD isn't sure of, which is saved as a star", () => {
    expect(lights(unclassed, { simbad: listedAs("Q?") })).toEqual([]);
  });

  it("leave out one that's still on the starless photograph, or was never on the photograph", () => {
    expect(lights(quasar, { left: 48 })).toEqual([]);
    expect(lights(quasar, { light: 5 })).toEqual([]);
  });
});
