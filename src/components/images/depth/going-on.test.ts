import { describe, expect, it } from "vitest";
import { earthPause } from "./earth-pause";
import { goingOnFrom } from "./going-on";

const moment = {
  shown: { share: 0.3, x: 2000, y: 1500 },
  wanted: { share: 0.4, x: 2100, y: 1600 },
  glide: { to: 1, pace: 1, moving: 0 },
  keeping: false,
  pause: earthPause(1),
};
const departure = { moment, lightYears: 360 };
const tadpoles = { nebula: 11_000, closest: 10_000 };
const place = { lightYears: 500, ra: 80, dec: 34 };

describe("when the photograph is set at another distance", () => {
  it("goes on moving as before while it keeps its size", () => {
    expect(goingOnFrom(departure, { ...tadpoles, keeping: "size" })).toBe(
      moment,
    );
  });

  it("stops the same distance from Earth when that's what is kept", () => {
    const next = goingOnFrom(departure, { ...tadpoles, keeping: "distance" });
    expect(next?.shown.share).toBeCloseTo(360 / 11_000);
    expect(next?.wanted.share).toBeCloseTo(360 / 11_000);
    expect(next?.glide).toBeUndefined();
  });

  it("keeps its size instead when the reader is already past the object", () => {
    const past = { moment, lightYears: 10_500 };
    expect(goingOnFrom(past, { ...tadpoles, keeping: "distance" })).toBe(
      moment,
    );
  });

  it("heads back to Earth for a view with no place, as after pressing Back", () => {
    const next = goingOnFrom(departure, {
      ...tadpoles,
      view: { object: "IC 410" },
    });
    expect(next?.shown).toEqual(moment.shown);
    expect(next?.wanted.share).toBe(0);
    expect(next?.glide).toBeUndefined();
  });

  it("opens at the view's own place, or on the trip in from the ground", () => {
    expect(goingOnFrom(departure, { ...tadpoles, view: { place } })).toBe(
      undefined,
    );
    expect(goingOnFrom(departure, { ...tadpoles, view: { sky: 0 } })).toBe(
      undefined,
    );
  });
});
