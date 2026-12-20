import { expect, it } from "vitest";
import { readSideStars, sideStarsFile } from "./side-stars-file";

const photographed = { peak: 1.5, spread: 40 };
const stars = [
  { x: 120.5, y: 40.25, at: 0.5, magnitude: 9.512, color: 812 },
  { x: 5999, y: 3999, at: 0.125, magnitude: 15.75, color: -120 },
  { x: 3, y: 1999, at: 1, magnitude: -0.5, color: 3400 },
];

it("reads back each star's magnitude and color exactly", () => {
  const read = readSideStars(sideStarsFile(stars, photographed).buffer);
  expect(read.photographed).toEqual(photographed);
  expect(
    read.stars.map(({ magnitude, color }) => ({ magnitude, color })),
  ).toEqual(stars.map(({ magnitude, color }) => ({ magnitude, color })));
});

it("reads back each star's place to within a tenth of a pixel", () => {
  const read = readSideStars(sideStarsFile(stars, photographed).buffer);
  read.stars.forEach((star, i) => {
    expect(star.x).toBeCloseTo(stars[i].x, 1);
    expect(star.y).toBeCloseTo(stars[i].y, 1);
    expect(star.at).toBeCloseTo(stars[i].at, 4);
  });
});

it("takes ten bytes a star", () => {
  expect(sideStarsFile(stars, photographed).byteLength).toBe(16 + 3 * 10);
});
