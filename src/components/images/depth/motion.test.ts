/** How the view lets go of a star when the reader moves, and what stays under the pointer. */
import { afterEach, expect, it, vi } from "vitest";
import { flightBetween } from "./flight";
import { createMotion } from "./motion";
import { projectionFor } from "./projection";
import { travelFor } from "./travel";

afterEach(() => {
  vi.unstubAllGlobals();
});

function besideStar() {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  let frame: FrameRequestCallback;
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => {
    frame = next;
    return 1;
  });
  const travel = travelFor(4600, 28000);
  const projection = projectionFor(
    {
      width: 4600,
      height: 3500,
      distance: 4600,
      plateSolve: {
        CRPIX1: 2300,
        CRPIX2: 1750,
        CRVAL1: 98,
        CRVAL2: 5,
        CD1_1: 1 / 3000,
        CD1_2: 0,
        CD2_1: 0,
        CD2_2: 1 / 3000,
      },
    },
    { width: 1600, height: 800, clientWidth: 1600, clientHeight: 800 },
    travel,
  );
  const motion = createMotion(
    { along: travel.alongAt(650), x: 2300, y: 1750 },
    { travel, projection, onMove() {}, onFrame: () => false },
  );
  const star = projection.place(-1200, 1750, 1452);
  motion.keepOnStage(star);
  motion.keepInView();
  motion.jump();
  // The leftmost the middle of the view can be without a star to keep.
  const farthestLeft = (along: number) =>
    projection.within(along, -Infinity, 1750)[0];
  return {
    motion,
    travel,
    projection,
    farthestLeft,
    star,
    step: (now = 16) => frame(now),
  };
}

it("lets the star leave the stage as soon as the reader scrolls toward the left edge", () => {
  const { motion, travel, farthestLeft, star, step } = besideStar();
  const start = motion.shown.x;
  expect(start).toBeLessThan(farthestLeft(motion.shown.along));
  for (const distance of [725, 1378, 1466]) {
    motion.travelTo(travel.alongAt(distance), { anchor: { x: 1, y: 400 } });
    motion.keepInView();
    expect(motion.wanted.x).toBeCloseTo(farthestLeft(motion.wanted.along));
  }
  step();
  expect(motion.shown.x).toBeLessThan(farthestLeft(motion.shown.along));
  motion.travelTo(travel.alongAt(650));
  motion.keepOnStage(star);
  motion.keepInView();
  expect(motion.wanted.x).toBe(start);
});

it("returns inside the edges when the reader drags or uses the slider", () => {
  const { motion, farthestLeft } = besideStar();
  motion.navigate(motion.wanted.along, 0, 1750);
  expect(motion.wanted.x).toBe(farthestLeft(motion.wanted.along));
  const { motion: sliding } = besideStar();
  sliding.glideTo(1);
  sliding.keepInView();
  expect(sliding.wanted.x).toBe(farthestLeft(sliding.wanted.along));
});

it("keeps what the reader points at under the pointer all the way from Earth", () => {
  const { motion, projection } = besideStar();
  const anchor = { x: 1200, y: 400 };
  motion.position(0, 2300, 1750);
  const underPointer = () =>
    motion.wanted.x + 400 * projection.photoPixelsPerPixel(motion.wanted.along);
  const pointedAt = underPointer();
  for (let share = 0.05; share <= 1; share += 0.05) {
    motion.travelTo(share, { anchor });
    expect(underPointer()).toBeCloseTo(pointedAt);
  }
});

it("goes on moving the same way when the photograph is set at another distance", () => {
  const { motion, step } = besideStar();
  motion.travelTo(0.4, { anchor: { x: 1200, y: 400 } });
  step();
  const { moment } = motion;
  const next = besideStar();
  next.motion.resume(moment);
  expect(next.motion.shown.x).toBeCloseTo(motion.shown.x);
  expect(next.motion.shown.along).toBeCloseTo(motion.shown.along);
  expect(next.motion.wanted.along).toBeCloseTo(0.4);
});

it("brings what the keys head for to the middle of the view on the way there", () => {
  const { motion, step } = besideStar();
  const object = { x: 3600, y: 900 };
  motion.position(0, 2300, 1750);
  motion.travelTo(0.05, { toward: object });
  expect(motion.wanted.x).toBeGreaterThan(2300);
  expect(motion.wanted.x).toBeLessThan(3600);
  for (let along = 0.1; along <= 1; along += 0.1)
    motion.travelTo(along, { toward: object });
  expect(motion.wanted).toMatchObject(object);

  motion.position(0, 2300, 1750);
  motion.glideTo(1, object);
  for (let now = 16; now < 8000; now += 16) step(now);
  expect(motion.wanted).toMatchObject({ along: 1, ...object });
});

it("moves sideways gradually as it glides, even away from the edges", () => {
  const { motion, travel, step } = besideStar();
  motion.position(travel.alongAt(2300), 2300, 1750);
  motion.jump();
  motion.glideTo(1, { x: 3300, y: 1750 });
  step(16);
  let before = motion.shown.x;
  let farthest = 0;
  for (let now = 32; now < 8000; now += 16) {
    step(now);
    farthest = Math.max(farthest, motion.shown.x - before);
    before = motion.shown.x;
  }
  expect(farthest).toBeLessThan(60);
  expect(motion.shown.x).toBeCloseTo(3300);
});

it("flies to a spot in its own time, and stops where it is when the reader moves", () => {
  const { motion, travel, projection, step } = besideStar();
  const stage = { clientWidth: 1600, clientHeight: 800 };
  const to = { along: travel.alongAt(3000), x: 2400, y: 1700 };
  const flight = () =>
    flightBetween(motion.wanted, to, { travel, projection, stage });
  let now = 16;
  const flyFor = (ms: number) => {
    for (const end = now + ms; now < end; now += 16) step(now);
  };
  motion.fly(flight());
  flyFor(2000);
  expect(motion.headingTo).toBe(to.along);
  const { along, x, y } = motion.wanted;
  expect(along).toBeGreaterThan(travel.alongAt(650));
  expect(along).toBeLessThan(to.along);
  motion.navigate(along, x, y);
  flyFor(1000);
  expect(motion.wanted.along).toBe(along);

  motion.fly(flight());
  flyFor(8000);
  expect(motion.wanted).toEqual(to);
});

it("flies from where the view shows the reader, past the photograph's edges if the way goes there", () => {
  const { motion, travel, farthestLeft, step } = besideStar();
  const { along } = motion.shown;
  const [from, to] = [
    { along, x: -500, y: 1750 },
    { along: travel.alongAt(3000), x: 2400, y: 1750 },
  ];
  expect(from.x).toBeLessThan(farthestLeft(along));
  motion.fly({ to, duration: 5000, at: () => from, dimsBesideAt: () => 1 });
  expect(motion.wanted).toEqual(from);
  step();
  expect(motion.wanted.x).toBe(-500);
  expect(motion.destination).toBe(to);
  expect(motion.dimsBeside).toBe(1);
});

it("slows from a flight's speed to a stop when the reader takes over", () => {
  const { motion, travel, projection, step } = besideStar();
  const stage = { clientWidth: 1600, clientHeight: 800 };
  const to = { along: travel.alongAt(3000), x: 2400, y: 1700 };
  motion.fly(flightBetween(motion.wanted, to, { travel, projection, stage }));
  let now = 0;
  const frame = () => {
    const before = motion.shown.along;
    step((now += 16));
    return motion.shown.along - before;
  };
  for (let i = 0; i < 120; i++) frame();
  const flying = frame();
  motion.stopFlying();
  motion.navigate(motion.wanted.along, motion.wanted.x, motion.wanted.y);
  const slowing = Array.from({ length: 30 }, frame);
  expect(slowing[0]).toBeGreaterThan(flying * 0.75);
  expect(slowing[0]).toBeLessThan(flying * 1.1);
  expect(slowing).toEqual([...slowing].sort((a, b) => b - a));
  expect(slowing.at(-1)).toBeLessThan(flying * 0.05);
});
