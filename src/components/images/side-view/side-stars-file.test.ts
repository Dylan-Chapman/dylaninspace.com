import { expect, it } from "vitest";
import { readSideStars, sideStarsFile } from "./side-stars-file";

it("reads back the stars it saves", () => {
  const stars = [
    { x: 120.5, y: 40.25, at: 0.5, magnitude: 9.5, color: 812 },
    { x: 3, y: 1999, at: 0.125, magnitude: 15.75, color: -120 },
  ];
  const photographed = { peak: 1.5, spread: 40 };
  const file = sideStarsFile(stars, photographed);
  expect(readSideStars(file.buffer)).toEqual({ photographed, stars });
});
