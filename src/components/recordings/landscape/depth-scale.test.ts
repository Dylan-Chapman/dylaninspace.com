import { expect, it } from "vitest";
import { cameraFor, roomIn, sizeFor, VIEWS } from "./camera";
import { depthScaleOf } from "./depth-scale";

it.each(["front", "side"] as const)(
  "gives the distance between two nearby places in the %s view",
  (view) => {
    const room = roomIn(720, true);
    const size = sizeFor(2, VIEWS[view].turn, room);
    const camera = cameraFor(VIEWS[view], 2, size, room);
    const seenAt = (z: number) => {
      const row = (i: number) => camera[8 + i] * z + camera[12 + i];
      return { depth: (row(2) / row(3) + 1) / 2, away: row(3) };
    };
    const [one, other] = [seenAt(0), seenAt(0.1)];
    const distance =
      (one.depth - other.depth) * depthScaleOf(camera) * one.away * other.away;
    expect(distance).toBeCloseTo(one.away - other.away, 2);
  },
);
