import { describe, expect, it } from "vitest";
import {
  arrivalFrom,
  headedBetween,
  panShare,
  samePicture,
  type Shot,
  shotBetween,
} from "./arrival";

// The Tadpoles, as large at the Flaming Star's distance as at their own.
const photo = { x: 4521, y: 1591, scale: 0.9 };
const toward = [0.01, -0.005];
const atFlamingStar: Shot = { eye: [2, -4, 1060], toward, photo, fade: 1 };
const atTadpoles: Shot = { eye: [20, -40, 9716], toward, photo, fade: 1 };
const elsewhere: Shot = {
  eye: [0, 0, 600],
  toward: [0, 0],
  photo: { x: 4294, y: 3204, scale: 4 },
  fade: 1,
};

describe("the view partway to another distance", () => {
  it("starts at one and ends at the other", () => {
    expect(shotBetween(elsewhere, atTadpoles, 0)).toEqual(elsewhere);
    const end = shotBetween(elsewhere, atTadpoles, 1);
    expect(end.eye).toEqual(atTadpoles.eye);
    expect(end.photo.x).toBeCloseTo(4521);
    expect(end.photo.scale).toBeCloseTo(0.9);
  });

  it("keeps the photograph still while the reader passes the stars", () => {
    const partway = shotBetween(atFlamingStar, atTadpoles, 0.4);
    expect(partway.photo).toEqual(photo);
    expect(partway.eye[2]).toBeGreaterThan(4000);
  });
});

describe("the pace the middle of the view moves at", () => {
  it("keeps one point of the picture still while the scale changes", () => {
    // Zooming from 4 to 1 while the middle goes from 0 to 300, the point at
    // 400 stays 100 pixels of the stage from the middle.
    for (const share of [0, 0.3, 0.7, 1]) {
      const scale = 4 * (1 / 4) ** share;
      const middle = 300 * panShare(4, 1, share);
      expect((400 - middle) / scale).toBeCloseTo(100);
    }
  });

  it("is even when the scale stays the same", () => {
    expect(panShare(2, 2, 0.4)).toBe(0.4);
  });
});

describe("a move to another distance", () => {
  it("ends once its time has passed, or at once with reduced motion", () => {
    const move = arrivalFrom(atFlamingStar);
    expect(move.next(atTadpoles, 100)).toBeDefined();
    expect(move.next(atTadpoles, 5000)).toBeUndefined();
    expect(
      arrivalFrom(atFlamingStar).next(atTadpoles, Infinity),
    ).toBeUndefined();
  });

  it("goes on with the reader's scrolling", () => {
    const move = arrivalFrom(atFlamingStar);
    move.next(atTadpoles, 0);
    const scrolled = { ...atTadpoles, eye: [20, -40, 9800] };
    expect(move.next(scrolled, 0)!.eye[2]).toBe(1060 + 84);
  });
});

describe("the dimming around the object the reader is headed to", () => {
  const outline = { x: 4521, y: 1591, rx: 987, ry: 1002, rotation: 0 };
  const tadpoles = { outline, dim: 1 };
  const spider = { outline: { ...outline, x: 7000 }, dim: 1 };

  it("comes and goes with the move when only one end has it", () => {
    expect(headedBetween(undefined, tadpoles, 0.3)?.dim).toBeCloseTo(0.3);
    expect(headedBetween(tadpoles, undefined, 0.3)?.dim).toBeCloseTo(0.7);
  });

  it("goes from around one object before it comes around another", () => {
    expect(headedBetween(tadpoles, spider, 0.25)).toEqual({
      ...tadpoles,
      dim: 0.5,
    });
    expect(headedBetween(tadpoles, spider, 0.5)?.dim).toBe(0);
    expect(headedBetween(tadpoles, spider, 0.75)).toEqual({
      ...spider,
      dim: 0.5,
    });
  });
});

it("knows the photograph keeps still when only its distance changes", () => {
  const near = { eye: [0, 0, 10], toward: [0, 0], photo, fade: 0 };
  const far = { ...near, eye: [0, 0, 90] };
  expect(samePicture(near, far)).toBe(true);
  const moved = { ...far, photo: { ...photo, x: photo.x + 20 } };
  expect(samePicture(near, moved)).toBe(false);
  const larger = { ...far, photo: { ...photo, scale: photo.scale * 0.9 } };
  expect(samePicture(near, larger)).toBe(false);
});
