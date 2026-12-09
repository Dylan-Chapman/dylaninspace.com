import { describe, expect, it } from "vitest";
import {
  altitudeOf,
  directionOf,
  facingFor,
  lookingToward,
} from "@/utils/sky/horizon";

describe("directionOf", () => {
  it("puts a point overhead when its declination is the latitude and it's highest", () => {
    expect(altitudeOf(directionOf([98, 35], 98, 35))).toBeCloseTo(90, 3);
  });

  it("puts a point south of overhead lower in the south", () => {
    // The Rosette, from Oklahoma.
    const [east, north] = directionOf([98, 5], 98, 35);
    expect(altitudeOf(directionOf([98, 5], 98, 35))).toBeCloseTo(60, 6);
    expect(east).toBeCloseTo(0, 6);
    expect(north).toBeLessThan(0);
  });

  it("puts a point that has passed its highest in the west", () => {
    const [east] = directionOf([90, 5], 98, 35);
    expect(east).toBeLessThan(0);
  });
});

describe("facingFor", () => {
  it("faces south for a point south of overhead, north otherwise", () => {
    expect(facingFor(5, 35)).toBe("south");
    expect(facingFor(69, 35)).toBe("north");
  });
});

describe("lookingToward", () => {
  it("puts the horizon straight ahead in the middle", () => {
    const [x, y] = lookingToward("south")([0, -1, 0])!;
    expect(x).toBeCloseTo(0, 6);
    expect(y).toBeCloseTo(0, 6);
  });

  it("puts west to the right facing south, and east to the right facing north", () => {
    expect(lookingToward("south")([-0.6, -0.8, 0])![0]).toBeGreaterThan(0);
    expect(lookingToward("north")([0.6, 0.8, 0])![0]).toBeGreaterThan(0);
  });

  it("puts higher points higher up", () => {
    const low = lookingToward("south")([0, -0.9, 0.44])!;
    const high = lookingToward("south")([0, -0.5, 0.87])!;
    expect(high[1]).toBeGreaterThan(low[1]);
  });

  it("leaves out the sky behind the viewer", () => {
    expect(lookingToward("south")([0, 1, 0])).toBeUndefined();
  });
});
