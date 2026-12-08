// Draw the horizon's rows of hills from a seed, and find where its plants stand.
import { random, seedFrom, r2 } from "@/utils/random";
import type { PlantKind } from "./reeds";

export type Plant = { at: number; kind: PlantKind };

const width = 1600;
const height = 180;

// Far hills are higher and rougher (a distant tree line); near ones are smooth.
const rows = [
  {
    level: 0.38,
    swell: 22,
    roughness: 0.9,
    color: "var(--color-night-800)",
    opacity: 1,
  },
  {
    level: 0.58,
    swell: 16,
    roughness: 0.5,
    color: "var(--color-night-900)",
    opacity: 0.85,
  },
  {
    level: 0.8,
    swell: 10,
    roughness: 0,
    color: "var(--color-night-900)",
    opacity: 1,
  },
];

/**
 * The hills as SVG paths in a box `width` by `height`, farthest first, and
 * where each plant stands: its left edge and its height above the bottom, as
 * percentages of the box.
 */
export function drawHorizon(seed: string, plants: Plant[]) {
  const rng = random(seedFrom(seed));

  const hills = rows.map(({ level, swell, roughness, color, opacity }) => {
    const waves = Array.from({ length: 3 }, (_, i) => ({
      cycles: rng.range(0.8, 2.4) * (i + 1),
      phase: rng.range(0, Math.PI * 2),
      amplitude: swell / (i + 1),
    }));
    // The height of the row's smooth curve at x, without its roughness.
    const top = (x: number) =>
      waves.reduce(
        (y, w) =>
          y +
          w.amplitude *
            Math.sin((x / width) * Math.PI * 2 * w.cycles + w.phase),
        level * height,
      );
    let d = `M0 ${height}`;
    for (let x = 0; x <= width; x += 8) {
      d += `L${x} ${r2(top(x) + rng.range(-roughness, roughness))}`;
    }
    return { d: `${d}L${width} ${height}Z`, color, opacity, top };
  });

  // Each plant stands on the nearest row, measured up from the bottom, so it
  // stays on the hill however the hills are stretched to fit the page.
  const nearest = hills[hills.length - 1];
  const placed = plants.map(({ at, kind }, i) => ({
    kind,
    seed: `${seed}-${i}`,
    left: at * 100,
    bottom: ((height - nearest.top(at * width)) / height) * 100,
  }));

  return {
    width,
    height,
    hills: hills.map(({ d, color, opacity }) => ({ d, color, opacity })),
    placed,
  };
}
