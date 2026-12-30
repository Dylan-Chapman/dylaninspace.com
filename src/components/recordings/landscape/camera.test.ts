import { describe, expect, it } from "vitest";
import {
  cameraFor,
  closestTo,
  distancesOf,
  onScreen,
  frequencyNear,
  onGround,
  pullBackNeeded,
  roomIn,
  sizeFor,
  turnedBy,
  VIEWS,
} from "./camera";
import type { Angles, Point, Room } from "./camera";

const PHONE = 375 / 500;
const DESKTOP = 1000 / 670;
const WIDE = 1920 / 620;
const SCREENS = [
  ["a phone", PHONE],
  ["a desktop", DESKTOP],
  ["a wide screen", WIDE],
] as const;
const HEIGHT = 620;
const ROOM = roomIn(HEIGHT, true);

function look(view: keyof typeof VIEWS, aspect: number) {
  const size = sizeFor(aspect, VIEWS[view].turn, ROOM);
  const camera = cameraFor(VIEWS[view], aspect, ROOM);
  return ([x, y, z]: Point) =>
    onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
}

describe.each(SCREENS)("the landscape on %s", (_, aspect) => {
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

it("measures how far the landscape's nearest and farthest corners are from the reader", () => {
  const depthFrom = (angles: Angles) => {
    const size = sizeFor(DESKTOP, angles.turn, ROOM);
    const camera = cameraFor(angles, DESKTOP, ROOM);
    const { nearest, farthest } = distancesOf(camera, size);
    return { size, nearest, depth: farthest - nearest };
  };
  const level = depthFrom({ turn: 0, tilt: 0 });
  expect(level.nearest).toBeGreaterThan(0);
  expect(level.depth).toBeCloseTo(2 * level.size[2]);
  const overhead = depthFrom({ turn: 0, tilt: Math.PI / 2 });
  expect(overhead.depth).toBeCloseTo(overhead.size[1]);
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

const TILTS = [0.12, VIEWS.front.tilt, 0.8, 1.2, Math.PI / 2];
const degrees = (turn: number, tilt: number = VIEWS.front.tilt) => ({
  turn: (turn * Math.PI) / 180,
  tilt,
});

/** The places in the view that the landscape reaches farthest: the corners of its ground and of the tall part over it. */
function reachIn(angles: Angles, aspect: number, room: Room, pullBack: number) {
  const [x, y, z] = sizeFor(aspect, angles.turn, room, pullBack);
  const camera = cameraFor(angles, aspect, room, pullBack);
  const places = [-z, z].flatMap((front) =>
    [-1, 1].flatMap((right) => [
      onScreen(camera, [right * x, 0, front]),
      onScreen(camera, [right * x * 0.72, y, front]),
    ]),
  );
  const lefts = places.map(({ left }) => left);
  const tops = places.map(({ top }) => top);
  return {
    left: Math.min(...lefts),
    right: Math.max(...lefts),
    top: Math.min(...tops),
    bottom: Math.max(...tops),
  };
}

describe.each([
  ["a phone", 375, 580],
  ["a phone held sideways", 812, 300],
  ["a desktop", 1440, 800],
  ["a wide screen", 1920, 620],
])("pulling back on %s", (_, width, height) => {
  const aspect = width / height;
  const NEARLY = 0.002;

  it("isn't needed straight on, however far the view is tilted", () => {
    for (const tilt of TILTS)
      for (const turn of [0, -90, 180])
        expect(
          pullBackNeeded(degrees(turn, tilt), aspect, roomIn(height, true)),
        ).toBe(0);
  });

  it("is slight for a slight turn", () => {
    const room = roomIn(height, true);
    expect(pullBackNeeded(degrees(1), aspect, room)).toBeLessThan(0.15);
  });

  it.each([
    ["with names above it", true],
    ["without names", false],
  ])("shows the whole landscape at every angle, %s", (_, named) => {
    const room = roomIn(height, named);
    for (const tilt of TILTS) {
      for (let turn = 1; turn < 180; turn += 4) {
        const angles = degrees(turn, tilt);
        const needed = pullBackNeeded(angles, aspect, room);
        // The view may still be farther back, from turning past this angle.
        for (const pullBack of [needed, 1]) {
          const reach = reachIn(angles, aspect, room, pullBack);
          expect(reach.left).toBeGreaterThan(0);
          expect(reach.right).toBeLessThan(1);
          expect(reach.top).toBeGreaterThan(room.above - NEARLY);
          expect(reach.bottom).toBeLessThan(1 - room.belowCorners + NEARLY);
        }
      }
    }
  });
});

it("still fills most of the width after a slight turn on a phone held sideways", () => {
  const [width, height] = [812, 300];
  const room = roomIn(height, true);
  const angles = degrees(5);
  const needed = pullBackNeeded(angles, width / height, room);
  const { left, right } = reachIn(angles, width / height, room, needed);
  expect(right - left).toBeGreaterThan(0.75);
});

it.each(SCREENS)(
  "only turns once it's all the way back, without sliding, swelling or changing shape, on %s",
  (_, aspect) => {
    const size = sizeFor(aspect, 0, ROOM, 1);
    const still = cameraFor(degrees(0), aspect, ROOM, 1);
    const middleTop = onScreen(still, [0, 0, 0]).top;
    for (let turn = 0; turn < 360; turn += 10) {
      const angles = degrees(turn);
      const camera = cameraFor(angles, aspect, ROOM, 1);
      const middle = onScreen(camera, [0, 0, 0]);
      expect(middle.left).toBeCloseTo(0.5);
      expect(middle.top).toBeCloseTo(middleTop);
      expect(camera[15]).toBeCloseTo(still[15]);
      expect(sizeFor(aspect, angles.turn, ROOM, 1)).toEqual(size);
    }
  },
);
