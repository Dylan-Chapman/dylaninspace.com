import { expect, it } from "vitest";
import { heightOf, tallestRidge } from "./surface";

/** How loud each of 100 rows of frequencies gets, silent but for one. */
function loudAt(frequency: number, loud: number) {
  const rows = new Uint8Array(100);
  rows[Math.round((1 - frequency) * 100)] = loud;
  return rows;
}

it("is as tall as the loudest sound in the middle frequencies", () => {
  expect(tallestRidge(loudAt(0.5, 204))).toBeCloseTo(heightOf(0.8));
});

it("leaves the slope at the low edge low, however strong the wind is", () => {
  expect(tallestRidge(loudAt(0.02, 255))).toBeLessThan(0.1);
});

it("is flat for silence", () => {
  expect(tallestRidge(new Uint8Array(100))).toBe(0);
});
