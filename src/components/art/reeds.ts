// Draw a clump of grass, reeds or a seed head from a seed, as SVG paths.
import { random, seedFrom, r2 } from "@/utils/random";

export type PlantKind = "tuft" | "reeds" | "seedhead";

type Point = { x: number; y: number };
const p = ({ x, y }: Point) => `${r2(x)} ${r2(y)}`;

const width = 80;

/** A point and its direction along a bowed stem from base to top. */
function stem(base: Point, top: Point, bow: number) {
  const c1 = { x: base.x + bow, y: base.y + (top.y - base.y) * 0.4 };
  const c2 = { x: top.x + bow * 0.4, y: base.y + (top.y - base.y) * 0.75 };
  const at = (t: number) => {
    const u = 1 - t;
    const mix = (k: "x" | "y") =>
      u * u * u * base[k] +
      3 * u * u * t * c1[k] +
      3 * u * t * t * c2[k] +
      t * t * t * top[k];
    const slope = (k: "x" | "y") =>
      3 * u * u * (c1[k] - base[k]) +
      6 * u * t * (c2[k] - c1[k]) +
      3 * t * t * (top[k] - c2[k]);
    return {
      x: mix("x"),
      y: mix("y"),
      angle: Math.atan2(slope("y"), slope("x")),
    };
  };
  return { d: `M${p(base)}C${p(c1)} ${p(c2)} ${p(top)}`, at };
}

/** A narrow seed or leaf shape from its base, pointing along an angle. */
function seedShape(
  base: Point,
  angle: number,
  length: number,
  breadth: number,
) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = (x: number, y: number) =>
    p({ x: base.x + x * c - y * s, y: base.y + x * s + y * c });
  return `M${m(0, 0)}Q${m(length * 0.4, -breadth)} ${m(length, 0)}Q${m(length * 0.4, breadth)} ${m(0, 0)}Z`;
}

/**
 * The plant in a box `width` by `height`, standing on the bottom middle:
 * the filled blades and seeds, the stems, and the fine seed hairs, each as
 * one path.
 */
export function drawPlant(seed: string, kind: PlantKind) {
  const rng = random(seedFrom(`${kind}:${seed}`));
  const height = kind === "tuft" ? 100 : 220;
  const ground = height;
  const middle = width / 2;

  const fills: string[] = [];
  const lines: string[] = [];
  const fine: string[] = [];

  // Blades of grass, leaning outward the farther they are from the middle.
  const blades = rng.int(8, 13);
  for (let i = 0; i < blades; i++) {
    const x = middle + rng.range(-12, 12);
    const h = rng.range(18, 46) * (kind === "tuft" ? 1 : 1.5);
    const lean = rng.range(-0.7, 0.7) + (x - middle) / 30;
    const tip = { x: x + lean * h * 0.6, y: ground - h };
    const w = rng.range(1.2, 2.2);
    const bend = { x: x + lean * h * 0.15, y: ground - h * 0.55 };
    fills.push(
      `M${p({ x: x - w, y: ground })}Q${p({ x: bend.x - w * 0.6, y: bend.y })} ${p(tip)}Q${p({ x: bend.x + w * 0.6, y: bend.y })} ${p({ x: x + w, y: ground })}Z`,
    );
  }

  if (kind === "seedhead") {
    // One tall stem with a round head; the seeds facing the wind are gone, and a
    // few of them drift away above it.
    const base = { x: middle + rng.range(-4, 4), y: ground };
    const head = { x: middle + rng.range(-10, 10), y: rng.range(40, 60) };
    const s = stem(base, head, rng.range(-8, 8));
    lines.push(s.d);
    fills.push(
      `M${p({ x: head.x - 2.6, y: head.y })}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0`,
    );
    const wind = rng.range(-1.1, -0.6);
    const seedAt = (at: Point, angle: number, length: number) => {
      const end = {
        x: at.x + Math.cos(angle) * length,
        y: at.y + Math.sin(angle) * length,
      };
      let d = `M${p(at)}L${p(end)}`;
      for (let k = -2; k <= 2; k++) {
        const a = angle + k * 0.32;
        d += `M${p(end)}l${r2(Math.cos(a) * 3.5)} ${r2(Math.sin(a) * 3.5)}`;
      }
      fine.push(d);
    };
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2 + rng.range(-0.05, 0.05);
      if (
        Math.abs(Math.atan2(Math.sin(angle - wind), Math.cos(angle - wind))) <
        0.6
      )
        continue;
      seedAt(
        {
          x: head.x + Math.cos(angle) * 2.8,
          y: head.y + Math.sin(angle) * 2.8,
        },
        angle,
        rng.range(13, 16),
      );
    }
    for (let i = 0; i < 3; i++) {
      const dist = 30 + i * 22 + rng.range(0, 8);
      seedAt(
        {
          x: head.x + Math.cos(wind) * dist + rng.range(-5, 5),
          y: head.y + Math.sin(wind) * dist + rng.range(-5, 5),
        },
        wind - 0.4 + rng.range(-0.4, 0.4),
        7,
      );
    }
  } else {
    // Stems with a row of seeds along the top third, on alternate sides.
    const stems = kind === "reeds" ? rng.int(3, 4) : rng.int(1, 3);
    for (let i = 0; i < stems; i++) {
      const x = middle + rng.range(-8, 8);
      const lean = rng.range(-0.3, 0.3) * (kind === "reeds" ? 1.6 : 1);
      const top = {
        x: x + lean * (kind === "reeds" ? 60 : 70),
        y: kind === "reeds" ? rng.range(6, 110) : rng.range(4, 26),
      };
      const s = stem({ x, y: ground }, top, lean * 18);
      lines.push(s.d);
      const seeds = rng.int(5, 8);
      let side = 1;
      for (let j = 0; j < seeds; j++) {
        const at = s.at(0.7 + (j / seeds) * 0.3);
        const length = rng.range(5, 7);
        fills.push(
          seedShape(at, at.angle + side * 0.35, length, length * 0.28),
        );
        side = -side;
      }
    }
  }

  return {
    width,
    height,
    fills: fills.join(""),
    lines: lines.join(""),
    fine: fine.join(""),
  };
}
