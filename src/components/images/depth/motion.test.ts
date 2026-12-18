/** How the view lets go of a star when the reader moves. */
import { afterEach, expect, it, vi } from "vitest";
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
  const star = projection.place(200, 1750, 1452);
  motion.keepOnStage(star);
  motion.keepInView();
  motion.jump();
  return { motion, travel, star, step: () => frame(16) };
}

it("lets the star leave the stage as soon as the reader scrolls toward the left edge", () => {
  const { motion, travel, star, step } = besideStar();
  const start = motion.shown.x;
  expect(start).toBeLessThan(2300);
  for (const distance of [725, 1378, 1466]) {
    motion.travelTo(travel.alongAt(distance), { anchor: { x: 1, y: 400 } });
    motion.keepInView();
    expect(motion.wanted.x).toBe(2300);
  }
  step();
  expect(motion.shown.x).toBeGreaterThan(start);
  expect(motion.shown.x).toBeLessThan(2300);
  motion.travelTo(travel.alongAt(650));
  motion.keepOnStage(star);
  motion.keepInView();
  expect(motion.wanted.x).toBe(start);
});

it("returns inside the edges when the reader drags or uses the slider", () => {
  const { motion } = besideStar();
  motion.navigate(motion.wanted.along, 0, 1750);
  expect(motion.wanted.x).toBe(2300);
  const { motion: sliding } = besideStar();
  sliding.glideTo(1);
  sliding.keepInView();
  expect(sliding.wanted.x).toBe(2300);
});
