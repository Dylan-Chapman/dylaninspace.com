import { expect, it } from "vitest";
import { heardAge, LEAD_SECONDS, RISE_SECONDS } from "./rise";
import { timeShown } from "./time-shown";

const PARTWAY = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99, 1];

it("shows the whole recording, then the last nine seconds played", () => {
  expect(timeShown(12, 60, 0)).toEqual({ edge: 60, span: 60 });
  expect(timeShown(12, 60, 1).span).toBeCloseTo(9);
});

it("starts a sound's rise before it's heard, by no more than the rise takes", () => {
  const playing = 12;
  const { edge } = timeShown(playing, 60, 1);
  expect(edge - playing).toBeCloseTo(LEAD_SECONDS);
  expect(LEAD_SECONDS).toBeLessThanOrEqual(RISE_SECONDS);
});

it("finds the sound being heard behind the front edge", () => {
  const playing = 12;
  const { edge, span } = timeShown(playing, 60, 1);
  expect(edge - heardAge({ running: 1, span }) * span).toBeCloseTo(playing);
});

it.each([0, 200, 515])(
  "keeps the time being played, %d s, in view all the way through closing in",
  (playing) => {
    for (const running of PARTWAY) {
      const { edge, span } = timeShown(playing, 515, running);
      expect(edge).toBeGreaterThanOrEqual(playing);
      expect(edge - span).toBeLessThanOrEqual(playing);
    }
  },
);

it("moves a recording shorter than nine seconds without closing in", () => {
  expect(timeShown(2, 5, 0)).toEqual({ edge: 5, span: 5 });
  expect(timeShown(2, 5, 1)).toEqual({ edge: 2 + LEAD_SECONDS, span: 5 });
});
