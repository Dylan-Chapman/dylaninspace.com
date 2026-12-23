import { describe, expect, it } from "vitest";
import type { Destination } from "./object-trip";
import { tripChoice } from "./trip-choice";

const destinationAt = (
  name: string,
  distance: number,
  x: number,
  y: number,
): Destination => {
  const outline = { x, y, rx: 1000, ry: 1000, rotation: 0 };
  return { name, label: name, distance, outline, each: [outline] };
};
const near = destinationAt("the near nebula", 1200, 2000, 4000);
const far = destinationAt("the far nebula", 11_000, 6000, 1500);
const destinations = [near, far];

const toward = (x: number, y: number, grown = 1.01) => ({
  toward: [x, y],
  scale: 8,
  grown,
});
const atFar = toward(6000, 1500);
const atNear = toward(2000, 4000);
const emptySky = toward(8000, 6000);

const choiceFrom = (
  how: Partial<Parameters<typeof tripChoice>[0]> = {},
): ReturnType<typeof tripChoice> =>
  tripChoice({
    destinations,
    current: near,
    choosing: true,
    away: false,
    returning: false,
    ...how,
  });

describe("leaving Earth", () => {
  it("heads for the object the reader travels toward", () => {
    expect(choiceFrom().next(true, atFar)).toBe(far);
  });

  it("heads for the photographed object from anywhere else", () => {
    expect(choiceFrom().next(true, emptySky)).toBe(near);
  });

  it("changes nothing when the reader isn't traveling toward anything", () => {
    expect(choiceFrom().next(true)).toBe(near);
  });

  it("keeps a trip that a link chose, whatever the reader travels toward", () => {
    const choice = choiceFrom({ current: far, choosing: false });
    expect(choice.next(true, atNear)).toBe(far);
    expect(choice.next(true, atNear)).toBe(far);
  });
});

describe("setting off", () => {
  it("still changes to another object the reader turns toward", () => {
    const choice = choiceFrom({ away: true });
    expect(choice.next(true, atFar)).toBe(far);
  });

  it("isn't changed by empty sky", () => {
    const choice = choiceFrom({ current: far, away: true });
    expect(choice.next(true, emptySky)).toBe(far);
  });

  it("is over once the photograph has grown", () => {
    const choice = choiceFrom({ away: true });
    expect(choice.next(true, toward(6000, 1500, 1.1))).toBe(near);
  });
});

describe("coming back to Earth", () => {
  it("lets go of the trip, even one that a link chose", () => {
    const choice = choiceFrom({ current: far, choosing: false, away: true });
    expect(choice.next(false)).toBe(near);
  });

  it("keeps a trip that a link chose on the way back, until the next time", () => {
    const choice = choiceFrom({
      current: far,
      choosing: false,
      away: true,
      returning: true,
    });
    expect(choice.next(false)).toBe(far);
    expect(choice.next(true, atNear)).toBe(far);
    expect(choice.next(false)).toBe(near);
  });
});

describe("pointing at an object", () => {
  it("says where the reader would go from Earth", () => {
    expect(choiceFrom().pointingAt(atFar)).toBe(far);
    expect(choiceFrom().pointingAt(emptySky)).toBe(near);
  });

  it("says where they're headed once they've left, or a link has chosen", () => {
    expect(choiceFrom({ away: true }).pointingAt(atFar)).toBe(near);
    const linked = choiceFrom({ current: far, choosing: false });
    expect(linked.pointingAt(atNear)).toBe(far);
  });
});
