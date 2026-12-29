import { describe, expect, it } from "vitest";
import {
  cameraFor,
  closestTo,
  onScreen,
  frequencyNear,
  onGround,
  pullBackNeeded,
  roomIn,
  sizeFor,
  turnedBy,
  VIEWS,
} from "./camera";
import type { Point } from "./camera";

const PHONE = 375 / 500;
const DESKTOP = 1000 / 670;
const WIDE = 1920 / 620;
const HEIGHT = 620;
const ROOM = roomIn(HEIGHT, true);

function look(view: keyof typeof VIEWS, aspect: number) {
  const size = sizeFor(aspect, VIEWS[view].turn, ROOM);
  const camera = cameraFor(VIEWS[view], aspect, ROOM);
  return ([x, y, z]: Point) =>
    onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
}

describe.each([
  ["a phone", PHONE],
  ["a desktop", DESKTOP],
  ["a wide screen", WIDE],
])("the landscape on %s", (_, aspect) => {
  it.each(["front", "side"] as const)("is all in view from the %s", (view) => {
    const place = look(view, aspect);
    // Sounds stand lower toward the ends, so none is this tall there.
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [-0.72, 1],
      [0.72, 1],
    ]) {
      for (const z of [-1, 1]) {
        const { left, top } = place([x, y, z]);
        expect(left).toBeGreaterThan(0);
        expect(left).toBeLessThan(1);
        expect(top).toBeGreaterThan(0);
        expect(top).toBeLessThan(1);
      }
    }
  });

  it.each(["front", "side"] as const)(
    "nearly fills the width or the height it's given from the %s",
    (view) => {
      const place = look(view, aspect);
      const corners = [-1, 1].flatMap((x) =>
        [-1, 1].flatMap((z) => [place([x, 0, z]), place([x * 0.72, 1, z])]),
      );
      const reach = (side: "left" | "top") => {
        const places = corners.map((corner) => corner[side]);
        return Math.max(...places) - Math.min(...places);
      };
      const heightGiven = 1 - ROOM.above - ROOM.below;
      expect(
        Math.max(reach("left"), reach("top") / heightGiven),
      ).toBeGreaterThan(0.95);
      expect(reach("left")).toBeGreaterThan(0.85);
    },
  );

  it("has a level front edge that nearly fills the width", () => {
    const place = look("front", aspect);
    const low = place([-1, 0, 1]);
    const high = place([1, 0, 1]);
    expect(high.left - low.left).toBeGreaterThan(0.85);
    expect(high.top).toBeCloseTo(low.top);
  });

  it("rests just above the bottom of the view", () => {
    const { top } = look("front", aspect)([0, 0, 1]);
    expect(top).toBeGreaterThan(0.9);
    expect(top).toBeLessThan(0.95);
  });
});

it("has later sounds to the right, seen from the side", () => {
  const place = look("side", DESKTOP);
  expect(place([0, 0, 1]).left).toBeGreaterThan(place([0, 0, -1]).left);
});

it("leaves room for the labels under it, even on a phone held sideways", () => {
  const height = 245;
  const aspect = 812 / height;
  const room = roomIn(height, true);
  const size = sizeFor(aspect, 0, room);
  const camera = cameraFor(VIEWS.front, aspect, room);
  const { top } = onGround(camera, size, 0, 0);
  expect((1 - top) * height).toBeGreaterThan(34);
  expect(roomIn(700, true).below).toBe(roomIn(900, true).below);
});

it("can't be tilted past overhead or below the ground", () => {
  expect(turnedBy(VIEWS.front, { turn: 0, tilt: 9 }).tilt).toBe(Math.PI / 2);
  expect(turnedBy(VIEWS.front, { turn: 0, tilt: -9 }).tilt).toBeGreaterThan(0);
});

it.each(["front", "side"] as const)(
  "finds the frequency under a place on the line being heard, seen from the %s",
  (view) => {
    const [width, height] = [1000, 640];
    const size = sizeFor(width / height, VIEWS[view].turn, ROOM);
    const camera = cameraFor(VIEWS[view], width / height, ROOM);
    const age = 0.03;
    for (const frequency of [0, 0.3, 1]) {
      const { left, top } = onGround(camera, size, frequency, age);
      const place = { x: left * width, y: top * height, width, height };
      expect(frequencyNear(camera, size, age, place)).toBeCloseTo(frequency, 2);
    }
  },
);

it("goes the short way to a view, however many times it was turned around", () => {
  const degrees = (turn: number) => ({ turn: (turn * Math.PI) / 180, tilt: 1 });
  const from = (turn: number) =>
    (closestTo(degrees(0), degrees(turn)).turn * 180) / Math.PI;
  expect(from(100)).toBeCloseTo(100);
  expect(from(3 * 360 + 20)).toBeCloseTo(20);
  expect(from(-350)).toBeCloseTo(10);
});

describe.each([
  ["a phone", PHONE],
  ["a desktop", DESKTOP],
  ["a wide screen", WIDE],
])("pulling back on %s", (_, aspect) => {
  const at = (degrees: number, tilt: number = VIEWS.front.tilt) => ({
    turn: (degrees * Math.PI) / 180,
    tilt,
  });

  it("isn't needed straight on, however far the view is tilted", () => {
    for (const tilt of [0.12, 0.6, 1.2]) {
      for (const degrees of [0, -90, 180]) {
        expect(pullBackNeeded(at(degrees, tilt), aspect, ROOM)).toBe(0);
      }
    }
  });

  it("is slight for a slight turn", () => {
    expect(pullBackNeeded(at(1), aspect, ROOM)).toBeLessThan(0.15);
  });

  it("goes far enough to show all of the landscape's ground", () => {
    for (let degrees = 1; degrees < 180; degrees += 4) {
      const angles = at(degrees);
      const spun = pullBackNeeded(angles, aspect, ROOM);
      const size = sizeFor(aspect, angles.turn, ROOM, spun);
      const camera = cameraFor(angles, aspect, ROOM, spun);
      for (const x of [-size[0], size[0]]) {
        for (const z of [-size[2], size[2]]) {
          const { left, top } = onScreen(camera, [x, 0, z]);
          expect(Math.min(left, top)).toBeGreaterThan(0);
          expect(Math.max(left, top)).toBeLessThan(1);
        }
      }
    }
  });
});

describe.each([
  ["a phone", PHONE],
  ["a desktop", DESKTOP],
  ["a wide screen", WIDE],
])("the landscape once it's turned by hand on %s", (_, aspect) => {
  const turns = Array.from({ length: 36 }, (_, i) => (i * Math.PI) / 18);
  const { tilt } = VIEWS.front;
  const size = sizeFor(aspect, 0, ROOM, 1);

  it("only turns, without sliding, swelling or changing shape", () => {
    const still = cameraFor({ turn: 0, tilt }, aspect, ROOM, 1);
    const middleTop = onScreen(still, [0, 0, 0]).top;
    for (const turn of turns) {
      const camera = cameraFor({ turn, tilt }, aspect, ROOM, 1);
      const middle = onScreen(camera, [0, 0, 0]);
      expect(middle.left).toBeCloseTo(0.5);
      expect(middle.top).toBeCloseTo(middleTop);
      expect(camera[15]).toBeCloseTo(still[15]);
      expect(sizeFor(aspect, turn, ROOM, 1)).toEqual(size);
    }
  });

  it("is all in view whichever way it's turned", () => {
    for (const turn of turns) {
      const camera = cameraFor({ turn, tilt }, aspect, ROOM, 1);
      for (const x of [-size[0], size[0]]) {
        for (const z of [-size[2], size[2]]) {
          const { left, top } = onScreen(camera, [x, 0, z]);
          expect(Math.min(left, top)).toBeGreaterThan(0);
          expect(Math.max(left, top)).toBeLessThan(1);
        }
      }
    }
  });
});
