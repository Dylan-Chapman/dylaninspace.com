import { describe, expect, it } from "vitest";
import { inFilePixels, scaleOf, scaledSolve } from "./measured-pixels";
import { outlineOnPhotograph } from "./other-objects";
import { pixelToSky, skyToPixel } from "./stars";

// The Flaming Star's solve, as it would be on a copy of the photograph half
// as large, 4294 by 3204 pixels.
const measured = { width: 4294, height: 3204 };
const solve = {
  CRPIX1: 2147.03,
  CRPIX2: 1602.02,
  CRVAL1: 80.40593,
  CRVAL2: 34.23487,
  CD1_1: 0.00101011,
  CD1_2: -0.00018774,
  CD2_1: 0.00018796,
  CD2_2: 0.00100995,
};
const ic405 = { x: 945, y: 1700, width: 2060, height: 2950, angle: 12 };
const entry = (image: { width: number; height: number }) => ({
  image,
  "plate-solve": { ...solve, NAXIS1: measured.width, NAXIS2: measured.height },
  object: {
    outline: ic405,
    others: [{ simbad: "IC 410" }, { simbad: "IC 417", outline: ic405 }],
  },
  "worth-finding": [{ star: "AE Aur" }, { outline: ic405 }],
});
const twiceAsLarge = { width: 8588, height: 6408 };

describe("a photograph uploaded at another size than it was measured at", () => {
  it("points each spot on it at the same place on the sky", () => {
    const larger = scaledSolve(solve, 2);
    for (const [x, y] of [
      [0, 0],
      [1000, 2500],
      [4294, 3204],
    ]) {
      const [ra, dec] = pixelToSky(solve, x, y);
      const [scaledRa, scaledDec] = pixelToSky(larger, 2 * x, 2 * y);
      expect(scaledRa).toBeCloseTo(ra, 9);
      expect(scaledDec).toBeCloseTo(dec, 9);
    }
  });

  it("keeps an entry's outlines over the same part of the photograph", () => {
    const { data, scale } = inFilePixels(entry(twiceAsLarge));
    expect(scale).toBe(2);
    expect(data.object.outline).toEqual({
      x: 1890,
      y: 3400,
      width: 4120,
      height: 5900,
      angle: 12,
    });
    for (const outlined of [data.object.others, data["worth-finding"]])
      expect(outlined.map(({ outline }) => outline)).toEqual([
        undefined,
        data.object.outline,
      ]);
  });

  it("keeps a catalog's outline over the same part of the photograph", () => {
    const ic410 = { ra: 80.65, dec: 33.5, major: 40, minor: 30, angle: 60 };
    const { data } = inFilePixels(entry(twiceAsLarge));
    const before = outlineOnPhotograph(ic410, solve);
    const after = outlineOnPhotograph(ic410, data["plate-solve"]!);
    expect(after.x).toBeCloseTo(2 * before.x, 6);
    expect(after.y).toBeCloseTo(2 * before.y, 6);
    expect(after.rx).toBeCloseTo(2 * before.rx, 6);
    expect(after.ry).toBeCloseTo(2 * before.ry, 6);
    expect(after.rotation).toBeCloseTo(before.rotation, 9);
  });

  it("works for a smaller copy too", () => {
    const { data, scale } = inFilePixels(entry({ width: 2147, height: 1602 }));
    expect(scale).toBe(0.5);
    const [x, y] = skyToPixel(data["plate-solve"]!, 80.65, 33.5);
    const [measuredX, measuredY] = skyToPixel(solve, 80.65, 33.5);
    expect(x).toBeCloseTo(measuredX / 2, 6);
    expect(y).toBeCloseTo(measuredY / 2, 6);
  });

  it("then says it was measured at the file's size, so scaling it again changes nothing", () => {
    const once = inFilePixels(entry(twiceAsLarge)).data;
    expect(once["plate-solve"]).toMatchObject({ NAXIS1: 8588, NAXIS2: 6408 });
    expect(inFilePixels(once)).toEqual({ data: once, scale: 1 });
  });

  it("is refused when its solve doesn't say what size it was measured at, since a resized copy would then move everything", () => {
    const {
      NAXIS1: _,
      NAXIS2: __,
      ...unsized
    } = entry(twiceAsLarge)["plate-solve"];
    const data = { ...entry(twiceAsLarge), "plate-solve": unsized };
    expect(() => inFilePixels(data as never)).toThrow(/NAXIS1 and NAXIS2/);
  });

  it("allows the pixel a resize rounds each side by", () => {
    expect(scaleOf(measured, { width: 6441, height: 4805 })).toBeCloseTo(1.5);
  });

  it("is refused when it was cropped, since no scale can put the outlines back", () => {
    expect(() => scaleOf(measured, { width: 8588, height: 5800 })).toThrow(
      /isn't the shape/,
    );
  });
});
