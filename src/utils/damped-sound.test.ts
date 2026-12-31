import { expect, it } from "vitest";
import { dampedSound } from "./damped-sound";
import type { Patch } from "./damping";

const RATE = 48_000;
const SECONDS = 3;

const tone = (hertz: number) =>
  Float32Array.from(
    { length: RATE * SECONDS },
    (_, i) => 0.25 * Math.sin((2 * Math.PI * hertz * i) / RATE),
  );
const together = (a: Float32Array, b: Float32Array) =>
  a.map((sample, i) => sample + b[i]);

/** The loudness from one time to another, in decibels. */
function level(sound: Float32Array, from = 0, to = SECONDS) {
  const part = sound.subarray(from * RATE, to * RATE);
  const power = part.reduce((sum, sample) => sum + sample ** 2, 0);
  return 10 * Math.log10(power / part.length);
}
/** How far apart two sounds get, leaving out the ends, where cutting off a tone makes a click with low sounds in it. */
const farthestApart = (a: Float32Array, b: Float32Array) =>
  a
    .subarray(0.1 * RATE, -0.1 * RATE)
    .reduce(
      (most, sample, i) => Math.max(most, Math.abs(sample - b[i + 0.1 * RATE])),
      0,
    );

const hum = tone(150);
const bird = tone(4000);
const below1000: Patch = {
  from: 0,
  to: SECONDS,
  low: 50,
  high: 1000,
  decibels: 10,
  fade: 0.5,
};

it("turns a low hum down by the patch's decibels, from the first moment to the last", () => {
  const [damped] = dampedSound([hum], RATE, [below1000]);
  expect(level(damped) - level(hum)).toBeCloseTo(-10, 1);
  expect(level(damped, 0, 0.1) - level(hum, 0, 0.1)).toBeCloseTo(-10, 0);
  expect(level(damped, 2.9, 3) - level(hum, 2.9, 3)).toBeCloseTo(-10, 0);
});

it("leaves a bird above the patch as it was", () => {
  const [damped] = dampedSound([together(hum, bird)], RATE, [below1000]);
  const [dampedHum] = dampedSound([hum], RATE, [below1000]);
  expect(farthestApart(damped, together(dampedHum, bird))).toBeLessThan(1e-4);
});

it("changes nothing outside a patch's time, and leaves the original alone", () => {
  const original = hum.slice();
  const [damped] = dampedSound([hum], RATE, [{ ...below1000, from: 1, to: 2 }]);
  expect(damped.slice(0, 0.9 * RATE)).toEqual(hum.slice(0, 0.9 * RATE));
  expect(damped.slice(2.1 * RATE)).toEqual(hum.slice(2.1 * RATE));
  expect(level(damped, 1.4, 1.6)).toBeLessThan(level(hum, 1.4, 1.6) - 9);
  expect(hum).toEqual(original);
});

it("keeps two channels apart", () => {
  const [left, right] = dampedSound([hum, bird], RATE, [below1000]);
  const [alone] = dampedSound([hum], RATE, [below1000]);
  expect(farthestApart(left, alone)).toBeLessThan(1e-4);
  expect(farthestApart(right, bird)).toBeLessThan(1e-4);
});

it("undoes what was turned down before", () => {
  const damped = dampedSound([hum], RATE, [below1000]);
  const [undone] = dampedSound(damped, RATE, [], [below1000]);
  expect(farthestApart(undone, hum)).toBeLessThan(0.005);
});
