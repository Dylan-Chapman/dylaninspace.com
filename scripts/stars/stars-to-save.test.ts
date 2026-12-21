import { describe, expect, it } from "vitest";
import type { FetchedStar } from "./build-stars.ts";
import { cropsWithTrips, starsToSave } from "./stars-to-save.ts";

const star = (
  magnitude: number,
  details: Partial<FetchedStar["details"]> = {},
  [x, y] = [0, 0],
): FetchedStar => ({
  x,
  y,
  magnitude,
  color: null,
  distance: 5000,
  nearest: 4000,
  farthest: 6000,
  details: { gaia: "182640361821885440", ...details },
});

const crop = {
  left: 1000,
  top: 1000,
  width: 1000,
  height: 1000,
  photograph: { width: 4000, height: 3000 },
};

describe("which stars are saved", () => {
  it("leaves out stars fainter than the limit, keeping the others in order", () => {
    const [bright, atLimit, faint] = [star(12), star(18.5), star(18.6)];
    expect(starsToSave([bright, atLimit, faint], 18.5, [])).toEqual([
      bright,
      atLimit,
    ]);
  });

  it("keeps a faint star that SIMBAD or Wikipedia names", () => {
    const named = [
      star(20, { simbad: "HH 889" }),
      star(20, { wikipedia: "Teide 1" }),
    ];
    expect(starsToSave(named, 18.5, [])).toEqual(named);
  });

  it("keeps faint stars in a trip's crop and a little way past its edges", () => {
    const inside = star(20, {}, [1500, 1500]);
    const justPast = star(20, {}, [2040, 1500]);
    const farOutside = star(20, {}, [2100, 1500]);
    expect(starsToSave([inside, justPast, farOutside], 18.5, [crop])).toEqual([
      inside,
      justPast,
    ]);
  });
});

describe("the crops an entry's trips show", () => {
  const outline = { x: 2000, y: 1500, width: 1000, height: 1000 };
  const entry = (others: object[]) =>
    ({
      "plate-solve": { NAXIS1: 4000, NAXIS2: 3000 },
      object: { others },
    }) as Parameters<typeof cropsWithTrips>[0];

  it("takes only the objects with a trip in 3D", () => {
    const others = [
      { simbad: "IC 417", outline },
      { simbad: "IC 410", outline, "trip-in-3d": true },
    ];
    expect(
      cropsWithTrips(entry(others), { width: 4000, height: 3000 }),
    ).toHaveLength(1);
  });

  it("counts in the photograph file's pixels, however large it was when the outline was measured", () => {
    const others = [{ simbad: "IC 410", outline, "trip-in-3d": true }];
    const [half] = cropsWithTrips(entry(others), { width: 2000, height: 1500 });
    expect(half.left + half.width / 2).toBeCloseTo(1000, 0);
    expect(half.top + half.height / 2).toBeCloseTo(750, 0);
  });

  it("stops when an object with a trip has no outline", () => {
    const others = [{ simbad: "IC 410", "trip-in-3d": true }];
    expect(() =>
      cropsWithTrips(entry(others), { width: 4000, height: 3000 }),
    ).toThrow("IC 410");
  });
});
