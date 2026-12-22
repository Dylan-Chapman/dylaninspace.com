import { describe, expect, it } from "vitest";
import {
  glide,
  pixelsPerSecond,
  startFollowing,
  startWithin,
} from "./close-view";

describe("a recording's close view", () => {
  it("draws every long recording at the same scale", () => {
    expect(pixelsPerSecond(1200, 60)).toBe(pixelsPerSecond(400, 120));
  });

  it("spreads a short recording over the whole width", () => {
    expect(pixelsPerSecond(1200, 10)).toBe(120);
  });

  it("stays still at the start and the end, and follows the sound between them", () => {
    expect(startFollowing(2, 20, 60)).toBe(0);
    expect(startFollowing(27, 20, 60)).toBe(20);
    expect(startFollowing(59, 20, 60)).toBe(40);
  });

  it("can't be moved past either end", () => {
    expect(startWithin(-5, 20, 60)).toBe(0);
    expect(startWithin(55, 20, 60)).toBe(40);
    expect(startWithin(5, 20, 20)).toBe(0);
  });

  it("glides the same distance however often it's drawn", () => {
    expect(glide(glide(0, 30, 8), 30, 8)).toBeCloseTo(glide(0, 30, 16));
  });

  it("arrives rather than creeping closer forever", () => {
    expect(glide(29.99, 30, 16)).toBe(30);
  });
});
