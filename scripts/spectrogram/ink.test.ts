import { describe, expect, it } from "vitest";
import { inkFor } from "./ink";

/** A steady quiet background with one call in it, the call's powers rising tenfold each step. */
const background = new Array(100).fill(1e-6);
const call = [1e-5, 1e-4, 1e-3, 1e-2];
const ink = inkFor(Float32Array.from([...background, ...call]));

describe("the ink", () => {
  it("leaves a steady background as bare paper", () => {
    expect(ink[0]).toBe(0);
  });

  it("is full for the loudest sound", () => {
    expect(ink.at(-1)).toBe(1);
  });

  it("gets darker with each step in loudness", () => {
    const steps = Array.from(ink.slice(-5));
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    expect(new Set(steps).size).toBe(steps.length);
  });

  it("is the same for a quiet copy of the recording", () => {
    const quieter = inkFor(
      Float32Array.from([...background, ...call], (power) => power / 100),
    );
    quieter.forEach((value, i) => expect(value).toBeCloseTo(ink[i]));
  });

  it("still reaches full for the loudest call when wind rumbles louder", () => {
    const calls = Float32Array.from([...background, ...call]);
    const withRumble = Float32Array.from([...calls, 1, 1]);
    const aboveRumble = withRumble.subarray(0, calls.length);
    expect(inkFor(withRumble)[calls.length - 1]).toBeLessThan(1);
    expect(inkFor(withRumble, aboveRumble)[calls.length - 1]).toBe(1);
  });

  it("is none at all for silence", () => {
    expect([...inkFor(new Float32Array(10))]).toEqual(new Array(10).fill(0));
  });
});
