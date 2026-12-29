import { expect, it } from "vitest";
import { starsIn } from "./stars";

const night = {
  width: 1000,
  height: 1000,
  count: 1000,
  share: 0.5,
  band: { x: 500, y: 500, slope: 0, spread: 100 },
};
const placesIn = (stars: ReturnType<typeof starsIn>) =>
  stars.flatMap(({ d }) =>
    [...d.matchAll(/M(\S+) (\S+?)h0/g)].map(([, x, y]) => ({ x: +x!, y: +y! })),
  );

it("scatters the same stars from the same seed", () => {
  expect(starsIn(night, "a walk")).toEqual(starsIn(night, "a walk"));
  expect(starsIn(night, "a creek")).not.toEqual(starsIn(night, "a walk"));
});

it("makes the brightest stars the rarest", () => {
  const counts = starsIn(night, "a walk").map(({ d }) => d.split("M").length);
  expect(counts).toEqual(counts.toSorted((a, b) => b - a));
});

it("crowds stars along the Milky Way, and leaves some everywhere", () => {
  const places = placesIn(starsIn(night, "a walk"));
  const near = places.filter(({ y }) => Math.abs(y - 500) < 100);
  expect(near.length).toBeGreaterThan(places.length / 2);
  for (const [from, to] of [
    [0, 200],
    [800, 1000],
  ] as const)
    expect(places.some(({ y }) => y >= from && y < to)).toBe(true);
});
