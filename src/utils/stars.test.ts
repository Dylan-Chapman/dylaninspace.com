import { describe, expect, it } from "vitest";
import {
  degreesPerPixel,
  FARTHEST_SAVED,
  NO_COLOR,
  pixelToSky,
  placedOn,
  readStars,
  skyToPixel,
  writeStars,
  type PlateSolve,
  type Stars,
} from "@/utils/stars";

// Three stars on a photograph of the Rosette Nebula, brightest first.
const stars: Stars = {
  count: 3,
  photographed: { peak: 1.25, spread: 36.5 },
  x: Float32Array.from([1480.25, 212.5, 2999.75]),
  y: Float32Array.from([1020.5, 1873.125, 0.5]),
  distance: Float32Array.from([5180, 1520, 4600]),
  nearest: Float32Array.from([4870, 1480, 3900]),
  farthest: Float32Array.from([5530, 1565, 4700]),
  magnitude: Uint16Array.from([6789, 11_432, 18_950]),
  color: Int16Array.from([120, 1430, NO_COLOR]),
};

describe("stars.bin", () => {
  it("reads back the same stars it was written with", () => {
    const read = readStars(writeStars(stars).buffer);
    expect(read).toEqual(stars);
  });

  it("reads back a photograph with no stars", () => {
    const none: Stars = {
      count: 0,
      photographed: { peak: 1.25, spread: 36.5 },
      x: new Float32Array(),
      y: new Float32Array(),
      distance: new Float32Array(),
      nearest: new Float32Array(),
      farthest: new Float32Array(),
      magnitude: new Uint16Array(),
      color: new Int16Array(),
    };
    expect(readStars(writeStars(none).buffer)).toEqual(none);
  });

  it("saves distances to the light-year up to a few thousand light-years, and within about 0.01% beyond", () => {
    const distances = [4, 1520, 4600, 9310, 61_000, 420_000];
    const read = readStars(
      writeStars({
        ...stars,
        count: distances.length,
        x: new Float32Array(distances.length),
        y: new Float32Array(distances.length),
        distance: Float32Array.from(distances),
        nearest: Float32Array.from(distances),
        farthest: Float32Array.from(distances),
        magnitude: new Uint16Array(distances.length),
        color: new Int16Array(distances.length),
      }).buffer,
    );
    expect(Array.from(read.distance.slice(0, 3))).toEqual([4, 1520, 4600]);
    read.distance.forEach((saved, i) =>
      expect(Math.abs(saved - distances[i]) / distances[i]).toBeLessThan(
        1.1e-4,
      ),
    );
  });

  it("saves a distance farther than a million light-years as a million", () => {
    const far = { ...stars, farthest: Float32Array.from([5530, 1565, 3e6]) };
    expect(readStars(writeStars(far).buffer).farthest[2]).toBe(FARTHEST_SAVED);
  });

  it("refuses a file written in another version of the layout", () => {
    const bytes = writeStars(stars);
    new DataView(bytes.buffer).setUint32(0, 1, true);
    expect(() => readStars(bytes.buffer)).toThrow(/version/);
  });

  it("refuses to write a star that's missing from one of the lists", () => {
    expect(() =>
      writeStars({ ...stars, distance: Float32Array.from([5180, 1520]) }),
    ).toThrow(/distance/);
  });
});

// About 2 arcseconds a pixel, turned 12° from north, with y increasing down
// the photograph.
const scale = 2 / 3600;
const turn = (12 * Math.PI) / 180;
const rosette: PlateSolve = {
  CRPIX1: 1480.5,
  CRPIX2: 1020.5,
  CRVAL1: 98.0,
  CRVAL2: 4.9,
  CD1_1: -scale * Math.cos(turn),
  CD1_2: scale * Math.sin(turn),
  CD2_1: scale * Math.sin(turn),
  CD2_2: -scale * Math.cos(turn),
};

describe("the plate solve", () => {
  it("measures a pixel on the sky however the photograph is turned", () => {
    const turnedBy = (angle: number) => ({
      ...rosette,
      CD1_1: -scale * Math.cos(angle),
      CD1_2: scale * Math.sin(angle),
      CD2_1: -scale * Math.sin(angle),
      CD2_2: -scale * Math.cos(angle),
    });
    expect(degreesPerPixel(turnedBy(0))).toBeCloseTo(scale, 12);
    expect(degreesPerPixel(turnedBy(turn))).toBeCloseTo(scale, 12);
  });

  it("puts the reference point at the reference pixel", () => {
    const [x, y] = skyToPixel(rosette, rosette.CRVAL1, rosette.CRVAL2);
    expect(x).toBeCloseTo(rosette.CRPIX1, 9);
    expect(y).toBeCloseTo(rosette.CRPIX2, 9);
  });

  it("turns a pixel into a point on the sky, and back", () => {
    for (const [x, y] of [
      [0, 0],
      [3000, 2000],
      [212.5, 1873.125],
      [1480.5, 1020.5],
      [-500, 2600],
    ]) {
      const [ra, dec] = pixelToSky(rosette, x, y);
      const [backX, backY] = skyToPixel(rosette, ra, dec);
      expect(backX).toBeCloseTo(x, 6);
      expect(backY).toBeCloseTo(y, 6);
    }
  });

  it("turns a point on the sky into a pixel, and back", () => {
    for (const [ra, dec] of [
      [97.8, 4.75],
      [98.21, 5.1],
      [98.0, 4.9],
    ]) {
      const [x, y] = skyToPixel(rosette, ra, dec);
      const [backRa, backDec] = pixelToSky(rosette, x, y);
      expect(backRa).toBeCloseTo(ra, 9);
      expect(backDec).toBeCloseTo(dec, 9);
    }
  });

  it("gives right ascensions from 0° up to 360° for a photograph across 0°", () => {
    const acrossZero = { ...rosette, CRVAL1: 0.05, CRVAL2: 41.27 };
    const ras = [
      [0, 1000],
      [3000, 1000],
    ].map(([x, y]) => pixelToSky(acrossZero, x, y)[0]);
    for (const ra of ras) {
      expect(ra).toBeGreaterThanOrEqual(0);
      expect(ra).toBeLessThan(360);
    }
    expect(Math.max(...ras) - Math.min(...ras)).toBeGreaterThan(300);
  });
});

describe("stars placed on the photograph", () => {
  // Stars fetched for a Rosette 4585 by 3475 pixels, reaching a little past
  // each edge.
  const fetched = {
    x: Float32Array.from([-229, 1480.25, 4814]),
    y: Float32Array.from([-173, 1873.125, 3648]),
  };

  it("fit the photograph they were fetched for", () => {
    expect(placedOn(fetched, 4585, 3475)).toBe(true);
  });

  it("don't fit a copy twice as large, where they'd cover only its top left", () => {
    expect(placedOn(fetched, 9170, 6950)).toBe(false);
  });

  it("don't fit a copy half as large, where they'd reach far past it", () => {
    expect(placedOn(fetched, 2292, 1737)).toBe(false);
  });
});
