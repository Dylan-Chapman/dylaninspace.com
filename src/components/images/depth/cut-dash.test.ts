import { describe, expect, it } from "vitest";
import { cutAtRing, type DashEnd } from "./cut-dash";

// A star in the middle of an 800-pixel stage, with its distance line running
// left to right through it, and nothing drawn within 20 pixels of it.
const star = { x: 400, y: 300 };
const reach = 20;
const end = (x: number, half: number): DashEnd => ({ x, y: 300, half });

describe("cutting a dash at the ring", () => {
  it("keeps a dash clear of the ring whole", () => {
    const [from, to] = [end(250, 2), end(330, 1.5)];
    expect(cutAtRing(from, to, star, reach)).toEqual([[from, to]]);
  });

  it("cuts a dash that ends inside the ring where it reaches the ring", () => {
    const [from, to] = [end(300, 3), end(410, 1)];
    const [[start, cut], ...rest] = cutAtRing(from, to, star, reach);
    expect(rest).toEqual([]);
    expect(start).toEqual(from);
    expect(cut.x).toBeCloseTo(380, 9);
    expect(cut.y).toBeCloseTo(300, 9);
  });

  it("follows the dash's taper at the new end", () => {
    const [from, to] = [end(300, 3), end(410, 1)];
    const [[, cut]] = cutAtRing(from, to, star, reach);
    // 380 is eight-elevenths of the way from 300 to 410.
    expect(cut.half).toBeCloseTo(3 - 2 * (8 / 11), 9);
  });

  it("splits a dash that crosses the ring in two", () => {
    const [from, to] = [end(340, 3), end(520, 1)];
    const pieces = cutAtRing(from, to, star, reach);
    expect(pieces.map(([a, b]) => [a.x, b.x])).toEqual([
      [340, 380],
      [420, 520],
    ]);
    expect(pieces[0][1].half).toBeCloseTo(3 - 2 * (40 / 180), 9);
    expect(pieces[1][0].half).toBeCloseTo(3 - 2 * (80 / 180), 9);
  });

  it("drops a dash that lies inside the ring", () => {
    expect(cutAtRing(end(385, 2), end(415, 2), star, reach)).toEqual([]);
  });

  it("drops a piece too short to see beside the ring", () => {
    const [from, to] = [end(378, 2), end(440, 2)];
    const pieces = cutAtRing(from, to, star, reach);
    expect(pieces.map(([a, b]) => [a.x, b.x])).toEqual([[420, 440]]);
  });

  it("cuts a dash running toward the star from any direction", () => {
    // From the lower right toward the upper left, along a 3-4-5 slope.
    const from = { x: 400 + 60, y: 300 + 80, half: 2 };
    const to = { x: 400 - 6, y: 300 - 8, half: 2 };
    const [[start, cut], ...rest] = cutAtRing(from, to, star, reach);
    expect(rest).toEqual([]);
    expect(start).toEqual(from);
    expect(cut.x).toBeCloseTo(400 + 12, 9);
    expect(cut.y).toBeCloseTo(300 + 16, 9);
  });
});
