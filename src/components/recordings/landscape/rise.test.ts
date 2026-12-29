import { expect, it } from "vitest";
import { edgeAt, heardAge, LEAD_SECONDS, RISE_SECONDS } from "./rise";

it("starts a sound's rise before it's heard, by no more than the rise takes", () => {
  const playing = 12;
  const edge = edgeAt(playing, 60, 1);
  expect(edge - playing).toBeCloseTo(LEAD_SECONDS);
  expect(LEAD_SECONDS).toBeLessThanOrEqual(RISE_SECONDS);
});

it("finds the sound being heard behind the front edge", () => {
  const [playing, span] = [12, 9];
  const edge = edgeAt(playing, 60, 1);
  expect(edge - heardAge({ running: 1, span }) * span).toBeCloseTo(playing);
});

it("ends at the recording's end when the whole recording shows", () => {
  expect(edgeAt(12, 60, 0)).toBe(60);
  expect(heardAge({ running: 0, span: 60 })).toBe(0);
});
