import { expect, it } from "vitest";
import { edgeAt, RISE_SECONDS, risenAge } from "./rise";

it("lets a sound finish rising just as it's heard", () => {
  const [playing, span] = [12, 9];
  const edge = edgeAt(playing, 60, 1);
  expect(edge - playing).toBeCloseTo(RISE_SECONDS);
  expect(edge - risenAge({ running: 1, span }) * span).toBeCloseTo(playing);
});

it("ends at the recording's end when the whole recording shows", () => {
  expect(edgeAt(12, 60, 0)).toBe(60);
  expect(risenAge({ running: 0, span: 60 })).toBe(0);
});
