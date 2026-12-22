import { expect, it } from "vitest";
import { glided, glideShare, type Pose } from "./glide";

const from: Pose = { angles: { turn: 0, tilt: 0.4 }, running: 0 };
const to: Pose = { angles: { turn: -1.5, tilt: 1.5 }, running: 1 };

function after(ms: number, frame: number) {
  let pose = from;
  for (let time = 0; time < ms; time += frame)
    pose = glided(pose, to, glideShare(frame, 260));
  return pose;
}

it("goes as far on a screen that redraws twice as often", () => {
  expect(after(200, 5).running).toBeCloseTo(after(200, 10).running);
});

it("arrives, rather than getting closer forever", () => {
  expect(after(4000, 10)).toBe(to);
});

it("goes straight there in one step for a reader who prefers less motion", () => {
  expect(glided(from, to, 1)).toBe(to);
});
