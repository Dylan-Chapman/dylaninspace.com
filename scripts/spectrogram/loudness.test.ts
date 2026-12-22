import { describe, expect, it } from "vitest";
import { loudnessFrom } from "./loudness";

/** A steady quiet background with one call in it, the call's powers rising tenfold each step. */
const background = new Array(100).fill(1e-6);
const call = [1e-5, 1e-4, 1e-3, 1e-2];
const loudness = loudnessFrom(Float32Array.from([...background, ...call]));

describe("the loudness", () => {
  it("is nothing for a steady background", () => {
    expect(loudness[0]).toBe(0);
  });

  it("is 1 for the loudest sound", () => {
    expect(loudness.at(-1)).toBe(1);
  });

  it("rises with each step in power", () => {
    const steps = Array.from(loudness.slice(-5));
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    expect(new Set(steps).size).toBe(steps.length);
  });

  it("is the same for a quiet copy of the recording", () => {
    const quieter = loudnessFrom(
      Float32Array.from([...background, ...call], (power) => power / 100),
    );
    quieter.forEach((value, i) => expect(value).toBeCloseTo(loudness[i]));
  });

  it("still reaches 1 for the loudest call when wind rumbles louder", () => {
    const calls = Float32Array.from([...background, ...call]);
    const withRumble = Float32Array.from([...calls, 1, 1]);
    const aboveRumble = withRumble.subarray(0, calls.length);
    expect(loudnessFrom(withRumble)[calls.length - 1]).toBeLessThan(1);
    expect(loudnessFrom(withRumble, aboveRumble)[calls.length - 1]).toBe(1);
  });

  it("is nothing for silence", () => {
    expect([...loudnessFrom(new Float32Array(10))]).toEqual(
      new Array(10).fill(0),
    );
  });
});
