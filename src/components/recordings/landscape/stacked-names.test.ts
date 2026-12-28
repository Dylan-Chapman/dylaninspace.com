import { expect, it } from "vitest";
import { stackedNames, type LinedName } from "./stacked-names";

const name = (x: number): LinedName => ({ x, width: 100, height: 20 });
const stacked = (...lines: number[]) => stackedNames(lines.map(name), 1000);

it("centers names with room between them, all at the same height", () => {
  expect(stacked(100, 300, 500)).toEqual([
    { left: 50, lift: 0 },
    { left: 250, lift: 0 },
    { left: 450, lift: 0 },
  ]);
});

it("puts the name farther left higher, with its line clear of the other name", () => {
  const [left, right] = stacked(300, 320);
  expect(right.lift).toBe(0);
  expect(right.left).toBeGreaterThan(300);
  expect(left.lift).toBeGreaterThanOrEqual(20);
});

it("stacks every name that would cover another", () => {
  const lifts = stacked(300, 310, 320).map(({ lift }) => lift);
  const lowestFirst = lifts.toSorted((a, b) => a - b);
  expect(lowestFirst[1] - lowestFirst[0]).toBeGreaterThanOrEqual(20);
  expect(lowestFirst[2] - lowestFirst[1]).toBeGreaterThanOrEqual(20);
});

it("puts the later of two sounds at the same frequency lower, beside their lines", () => {
  const [earlier, later] = stacked(300, 300);
  expect(later.lift).toBeLessThan(earlier.lift);
  expect(later.left).toBeGreaterThan(300);
  expect(earlier.left).toBe(250);
});

it("keeps a name inside the view", () => {
  const [first, last] = stacked(10, 990);
  expect(first.left).toBeGreaterThan(0);
  expect(last.left + 100).toBeLessThan(1000);
});
