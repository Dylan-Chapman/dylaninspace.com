import { describe, expect, it } from "vitest";
import { powerSpectrum } from "./power-spectrum";

const SIZE = 1024;

const sine = (cycles: number, volume = 1) =>
  Float32Array.from(
    { length: SIZE },
    (_, i) => volume * Math.sin((2 * Math.PI * cycles * i) / SIZE),
  );
const strongest = (powers: Float32Array) => powers.indexOf(Math.max(...powers));

describe("the power at each frequency", () => {
  it("runs from zero to half the sample rate", () => {
    expect(powerSpectrum(sine(10))).toHaveLength(SIZE / 2 + 1);
  });

  it.each([3, 64, 500])(
    "is strongest where a sine of %i cycles is",
    (cycles) => {
      expect(strongest(powerSpectrum(sine(cycles)))).toBe(cycles);
    },
  );

  it("is 1 for a sine at full volume, and a quarter at half the volume", () => {
    expect(powerSpectrum(sine(64))[64]).toBeCloseTo(1);
    expect(powerSpectrum(sine(64, 0.5))[64]).toBeCloseTo(0.25);
  });

  it("barely spreads from a frequency between two of the measured ones", () => {
    const powers = powerSpectrum(sine(64.5));
    expect(powers[100] / powers[64]).toBeLessThan(1e-6);
  });

  it("is zero for silence", () => {
    expect(Math.max(...powerSpectrum(new Float32Array(SIZE)))).toBe(0);
  });
});

it("refuses a length that isn't a power of two", () => {
  expect(() => powerSpectrum(new Float32Array(1000))).toThrow("power of two");
});
