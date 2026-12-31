import { describe, expect, it } from "vitest";
import type { Patch } from "@/utils/damping";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { dragged, gripAt, patchBetween, type Grip } from "./patch-shape";

const SECONDS = 40;
const REACH = { across: 0.01, up: 0.02 };
const truck: Patch = {
  from: 10,
  to: 20,
  low: 500,
  high: 2000,
  decibels: 6,
  fade: 0.5,
};
const spot = (time: number, hertz: number) => ({
  across: time / SECONDS,
  up: heightOfFrequency(hertz),
});
const drag = (
  grip: Grip,
  start: ReturnType<typeof spot>,
  end: ReturnType<typeof spot>,
) => dragged(truck, grip, { start, end, reach: REACH }, SECONDS);

describe("taking hold of a patch", () => {
  const grip = (time: number, hertz: number) =>
    gripAt(truck, spot(time, hertz), REACH, SECONDS);

  it("holds an edge or a corner near it, and the whole patch in its middle", () => {
    expect(grip(10.1, 1000)).toEqual(["from"]);
    expect(grip(20, 2000)).toEqual(["to", "high"]);
    expect(grip(15, 1000)).toEqual([]);
  });

  it("holds nothing outside it", () => {
    expect(grip(25, 1000)).toBeUndefined();
    expect(grip(15, 4000)).toBeUndefined();
  });
});

describe("dragging a patch", () => {
  it("moves one edge and leaves the rest", () => {
    expect(drag(["to"], spot(20, 1000), spot(25, 1500))).toEqual({
      ...truck,
      to: 25,
    });
  });

  it("goes all the way to the spectrogram's edge from near it", () => {
    expect(drag(["to", "low"], spot(20, 500), spot(39.8, 70))).toMatchObject({
      to: 40,
      low: 50,
    });
  });

  it("keeps its length as it moves, and stops at the recording's start", () => {
    expect(drag([], spot(15, 1000), spot(0, 1000))).toMatchObject({
      from: 0,
      to: 10,
      low: 500,
      high: 2000,
    });
  });

  it("never turns inside out", () => {
    const { from, to } = drag(["from"], spot(10, 1000), spot(35, 1000));
    expect(from).toBeLessThan(to);
  });
});

it.each([
  ["right", spot(40, 1000), spot(39.9, 300)],
  ["left", spot(0, 1000), spot(0.1, 300)],
  ["top", spot(10, 16_000), spot(20, 15_800)],
  ["bottom", spot(10, 50), spot(20, 55)],
])(
  "gives a patch drawn along the %s edge some length and height",
  (_, a, b) => {
    const { from, to, low, high } = patchBetween(a, b, REACH, SECONDS);
    expect(from).toBeLessThan(to);
    expect(low).toBeLessThan(high);
  },
);

it("gives a patch some length in a recording of a few seconds", () => {
  for (let across = 0; across <= 1; across += 0.01) {
    const place = { across, up: 0.5 };
    const { from, to } = patchBetween(place, place, REACH, 6.04);
    expect(from).toBeLessThan(to);
    expect(to).toBeLessThanOrEqual(6.04);
  }
});

it("draws the same new patch from either corner", () => {
  const corners = [spot(5, 100), spot(12, 1000)] as const;
  const drawn = patchBetween(...corners, REACH, SECONDS);
  expect(drawn).toMatchObject({ from: 5, to: 12, low: 100, high: 1000 });
  expect(patchBetween(corners[1], corners[0], REACH, SECONDS)).toEqual(drawn);
});
