import { expect, it } from "vitest";
import type { Angles } from "./camera";
import { glided, glideShare } from "./glide";

const from: Angles = { turn: 0, tilt: 0.4 };
const to: Angles = { turn: -1.5, tilt: 1.5 };

function after(ms: number, frame: number) {
  let angles = from;
  for (let time = 0; time < ms; time += frame)
    angles = glided(angles, to, glideShare(frame, 260));
  return angles;
}

it("goes as far on a screen that redraws twice as often", () => {
  expect(after(200, 5).turn).toBeCloseTo(after(200, 10).turn);
});

it("arrives, rather than getting closer forever", () => {
  expect(after(4000, 10)).toBe(to);
});

it("goes straight there in one step for a reader who prefers less motion", () => {
  expect(glided(from, to, 1)).toBe(to);
});
