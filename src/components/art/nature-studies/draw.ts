/**
 * Small nature drawings for the nature studies page, drawn from a seed like the
 * glyphs: a pressed sprig, a grass stem, a seed head, a single leaf, and grass
 * tufts in silhouette for the home page's hills.
 *
 * Drawings on paper use the same pencil-like shading as the moon: an outline,
 * with the side away from the light shaded in fine diagonal lines. The light
 * comes from the upper left, so the shaded half of each leaf is the one facing
 * down and to the right.
 */
import { random, seedFrom, r2 } from "@/utils/random";

type Point = { x: number; y: number };
type Rng = ReturnType<typeof random>;

export type Drawing = {
  width: number;
  height: number;
  /** Outlines, drawn at the full line weight. */
  lines: string[];
  /** Veins, awns and seed hairs, drawn at a lighter weight. */
  fine: string[];
  /** Areas shaded in diagonal lines. */
  shade: string[];
  /** Areas filled solid, such as silhouettes. */
  fills: string[];
};

export type Kind =
  | "sprig"
  | "grass"
  | "seedhead"
  | "leaf"
  | "branch"
  | "tuft"
  | "reeds";

const empty = (width: number, height: number): Drawing => ({
  width,
  height,
  lines: [],
  fine: [],
  shade: [],
  fills: [],
});

const p = ({ x, y }: Point) => `${r2(x)} ${r2(y)}`;

/** A point and its direction (in radians) along a cubic curve. */
function along(c: [Point, Point, Point, Point], t: number) {
  const [a, b, d, e] = c;
  const u = 1 - t;
  const at = (k: "x" | "y") =>
    u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k];
  const slope = (k: "x" | "y") =>
    3 * u * u * (b[k] - a[k]) + 6 * u * t * (d[k] - b[k]) + 3 * t * t * (e[k] - d[k]);
  return { x: at("x"), y: at("y"), angle: Math.atan2(slope("y"), slope("x")) };
}

/** A stem from one point to another, bowed to one side. */
function stem(rng: Rng, from: Point, to: Point, bow: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // The direction at right angles to the stem, for bowing it.
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const b1 = bow * rng.range(0.6, 1.2);
  const b2 = bow * rng.range(0.3, 1);
  const curve: [Point, Point, Point, Point] = [
    from,
    { x: from.x + dx * 0.33 + nx * b1, y: from.y + dy * 0.33 + ny * b1 },
    { x: from.x + dx * 0.7 + nx * b2, y: from.y + dy * 0.7 + ny * b2 },
    to,
  ];
  const [, c1, c2] = curve;
  return { curve, d: `M${p(from)}C${p(c1)} ${p(c2)} ${p(to)}` };
}

/**
 * A leaf from its base, pointing along an angle: an outline, a midrib, and its
 * shaded half. Bend curves the leaf to one side.
 */
function leaf(base: Point, angle: number, length: number, width: number, bend: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = (x: number, y: number) => p({ x: base.x + x * c - y * s, y: base.y + x * s + y * c });
  const L = length;
  const W = width;
  const tip = m(L, bend * 0.6);
  const upper = `C${m(L * 0.22, -W)} ${m(L * 0.68, -W * 0.9 + bend)} ${tip}`;
  const lower = `C${m(L * 0.68, W * 0.9 + bend)} ${m(L * 0.22, W)} ${m(0, 0)}`;
  const lowerOut = `C${m(L * 0.22, W)} ${m(L * 0.68, W * 0.9 + bend)} ${tip}`;
  const rib = `Q${m(L * 0.5, bend * 0.9)} `;
  // The half whose outward side faces down and to the right is in shadow.
  const lowerFacesShadow = -s + c > 0;
  return {
    outline: `M${m(0, 0)}${upper}${lower}Z`,
    rib: `M${m(0, 0)}Q${m(L * 0.5, bend * 0.9)} ${m(L * 0.9, bend * 0.6)}`,
    shade: lowerFacesShadow
      ? `M${m(0, 0)}${lowerOut}${rib}${m(0, 0)}Z`
      : `M${m(0, 0)}C${m(L * 0.22, -W)} ${m(L * 0.68, -W * 0.9 + bend)} ${tip}${rib}${m(0, 0)}Z`,
  };
}

function addLeaf(d: Drawing, l: ReturnType<typeof leaf>, veins = false) {
  d.lines.push(l.outline);
  if (veins) d.fine.push(l.rib);
  d.shade.push(l.shade);
}

/** A pressed sprig: a stem with leaves in turn on either side, getting smaller toward the tip. */
function sprig(rng: Rng): Drawing {
  const d = empty(100, 150);
  const base = { x: 50 + rng.range(-6, 6), y: 146 };
  const top = { x: 50 + rng.range(-16, 16), y: 14 + rng.range(0, 10) };
  const { curve, d: stemPath } = stem(rng, base, top, rng.range(-14, 14));
  d.lines.push(stemPath);
  const count = rng.int(5, 7);
  let side = rng.next() < 0.5 ? 1 : -1;
  for (let i = 0; i < count; i++) {
    const t = 0.16 + (i / count) * 0.74 + rng.range(-0.03, 0.03);
    const at = along(curve, t);
    const length = 34 * (1 - 0.5 * t) * rng.range(0.85, 1.1);
    const angle = at.angle + side * rng.range(0.7, 0.95);
    addLeaf(d, leaf(at, angle, length, length * 0.3, side * rng.range(1, 3)), true);
    side = -side;
  }
  const end = along(curve, 1);
  addLeaf(d, leaf(top, end.angle, 18, 5.4, rng.range(-1.5, 1.5)), true);
  return d;
}

/** A grass stem with a nodding head of seeds, and a blade or two from its base. */
function grass(rng: Rng): Drawing {
  const d = empty(100, 150);
  const base = { x: 46 + rng.range(-4, 4), y: 148 };
  const lean = rng.next() < 0.5 ? -1 : 1;
  const top = { x: 50 + lean * rng.range(14, 24), y: 16 + rng.range(0, 8) };
  const { curve, d: stemPath } = stem(rng, base, top, lean * rng.range(10, 18));
  d.lines.push(stemPath);
  // Seeds hang from the top third, pressed close to the stem.
  const count = rng.int(7, 10);
  let side = 1;
  for (let i = 0; i < count; i++) {
    const t = 0.62 + (i / count) * 0.36;
    const at = along(curve, t);
    const length = rng.range(9, 12) * (1 - 0.3 * (t - 0.62));
    const angle = at.angle + side * rng.range(0.3, 0.45);
    const l = leaf(at, angle, length, length * 0.24, 0);
    addLeaf(d, l);
    // A fine hair (an awn) continues past the tip of each seed.
    const tip = {
      x: at.x + Math.cos(angle) * length,
      y: at.y + Math.sin(angle) * length,
    };
    const awn = length * rng.range(0.7, 1.1);
    d.fine.push(
      `M${p(tip)}L${p({ x: tip.x + Math.cos(angle) * awn, y: tip.y + Math.sin(angle) * awn })}`,
    );
    side = -side;
  }
  // A long blade or two from a joint low on the stem, arching away from it.
  const blades = rng.int(1, 2);
  for (let i = 0; i < blades; i++) {
    const s = i === 0 ? -lean : lean;
    const joint = along(curve, rng.range(0.12, 0.3));
    const angle = joint.angle + s * rng.range(0.35, 0.55);
    const length = rng.range(42, 58);
    // Shape the blade as a stem with two edges that meet at its tip.
    const tip = { x: joint.x + Math.cos(angle) * length, y: joint.y + Math.sin(angle) * length + length * 0.35 };
    const arch = s * length * 0.45;
    const mid = { x: (joint.x + tip.x) / 2 + arch * 0.6, y: (joint.y + tip.y) / 2 - Math.abs(arch) * 0.7 };
    const w = 2.2;
    d.lines.push(
      `M${p(joint)}Q${p({ x: mid.x - w, y: mid.y - w })} ${p(tip)}Q${p({ x: mid.x + w, y: mid.y + w })} ${p({ x: joint.x + s * 1.5, y: joint.y + 2 })}`,
    );
  }
  return d;
}

/** A seed head that has lost a few seeds to the wind, with one or two drifting away. */
function seedhead(rng: Rng): Drawing {
  const d = empty(100, 150);
  const center = { x: 50 + rng.range(-6, 6), y: 46 };
  const base = { x: 48 + rng.range(-4, 4), y: 148 };
  const { d: stemPath } = stem(rng, base, { x: center.x, y: center.y + 4 }, rng.range(-10, 10));
  d.lines.push(stemPath);
  d.lines.push(`M${p({ x: center.x - 3.2, y: center.y })}a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0`);
  d.shade.push(`M${p({ x: center.x - 3.2, y: center.y })}a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0`);
  const count = 30;
  // The seeds facing the wind, upper right, are the ones already gone.
  const gone = rng.range(-1.1, -0.5);
  const seed = (at: Point, angle: number, length: number) => {
    const end = { x: at.x + Math.cos(angle) * length, y: at.y + Math.sin(angle) * length };
    let hairs = `M${p(at)}L${p(end)}`;
    for (let k = -2; k <= 2; k++) {
      const a = angle + k * 0.32;
      hairs += `M${p(end)}l${r2(Math.cos(a) * 4)} ${r2(Math.sin(a) * 4)}`;
    }
    d.fine.push(hairs);
  };
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rng.range(-0.05, 0.05);
    const off = Math.atan2(Math.sin(angle - gone), Math.cos(angle - gone));
    if (Math.abs(off) < 0.55) continue;
    const start = { x: center.x + Math.cos(angle) * 3.5, y: center.y + Math.sin(angle) * 3.5 };
    seed(start, angle, rng.range(17, 21));
  }
  // One or two seeds drifting off on the wind.
  const drifting = rng.int(1, 2);
  for (let i = 0; i < drifting; i++) {
    const dist = 40 + i * 16 + rng.range(0, 6);
    const at = {
      x: center.x + Math.cos(gone) * dist + rng.range(-4, 4),
      y: center.y + Math.sin(gone) * dist + rng.range(-4, 4),
    };
    seed(at, gone - 0.4 + rng.range(-0.3, 0.3), 9);
  }
  return d;
}

/** A single small leaf on a short stalk, as wide as it is long so it fits beside a line of text. */
function singleLeaf(rng: Rng): Drawing {
  const d = empty(40, 24);
  const base = { x: 6, y: 18 };
  const angle = -0.32 + rng.range(-0.06, 0.06);
  d.lines.push(`M${p({ x: 1, y: 21 })}Q${p({ x: 3, y: 19 })} ${p(base)}`);
  addLeaf(d, leaf(base, angle, 31, 8.5, rng.range(-1.5, -0.5)), true);
  return d;
}

/** A sprig lying on its side, long and low, to stand between sections of a piece. */
function branch(rng: Rng): Drawing {
  const d = empty(160, 44);
  const from = { x: 6, y: 26 + rng.range(-2, 2) };
  const to = { x: 146, y: 22 + rng.range(-3, 3) };
  const { curve, d: stemPath } = stem(rng, from, to, rng.range(-5, 5));
  d.lines.push(stemPath);
  const count = rng.int(6, 8);
  let side = rng.next() < 0.5 ? 1 : -1;
  for (let i = 0; i < count; i++) {
    const t = 0.1 + (i / count) * 0.8 + rng.range(-0.02, 0.02);
    const at = along(curve, t);
    const length = 21 * (1 - 0.35 * t) * rng.range(0.9, 1.1);
    addLeaf(d, leaf(at, at.angle + side * rng.range(0.6, 0.8), length, length * 0.34, side * 1.2), false);
    side = -side;
  }
  const end = along(curve, 1);
  addLeaf(d, leaf(to, end.angle, 13, 4.2, 0));
  return d;
}

/**
 * A tuft of grass in silhouette, filled solid, rising from the bottom middle of
 * its box: tapering blades and a few seed stems.
 */
function tuft(rng: Rng, tall = false): Drawing {
  const H = tall ? 220 : 100;
  const d = empty(80, H);
  const bx = 40;
  const blades = rng.int(8, 13);
  for (let i = 0; i < blades; i++) {
    const x = bx + rng.range(-12, 12);
    const h = rng.range(18, 46) * (tall ? 1.5 : 1);
    const lean = rng.range(-0.7, 0.7) + (x - bx) / 30;
    const tip = { x: x + lean * h * 0.6, y: H - h };
    const w = rng.range(1.2, 2.2);
    const ctrl = { x: x + lean * h * 0.15, y: H - h * 0.55 };
    d.fills.push(
      `M${p({ x: x - w, y: H })}Q${p({ x: ctrl.x - w * 0.6, y: ctrl.y })} ${p(tip)}Q${p({ x: ctrl.x + w * 0.6, y: ctrl.y })} ${p({ x: x + w, y: H })}Z`,
    );
  }
  const stems = tall ? rng.int(3, 4) : rng.int(1, 3);
  for (let i = 0; i < stems; i++) {
    const x = bx + rng.range(-8, 8);
    const lean = rng.range(-0.3, 0.3) * (tall ? 1.6 : 1);
    const top = { x: x + lean * (tall ? 60 : 70), y: tall ? rng.range(6, 110) : rng.range(4, 26) };
    const { curve, d: stemPath } = stem(rng, { x, y: H }, top, lean * 18);
    // Stems are drawn as lines in the fill color, at the silhouette's weight.
    d.lines.push(stemPath);
    const heads = rng.int(5, 8);
    let side = 1;
    for (let j = 0; j < heads; j++) {
      const at = along(curve, 0.7 + (j / heads) * 0.3);
      const a = at.angle + side * 0.35;
      const l = rng.range(5, 7);
      d.fills.push(leaf(at, a, l, l * 0.28, 0).outline);
      side = -side;
    }
  }
  return d;
}

const kinds: Record<Kind, (rng: Rng) => Drawing> = {
  sprig,
  grass,
  seedhead,
  leaf: singleLeaf,
  branch,
  tuft,
  reeds: (rng) => tuft(rng, true),
};

export function draw(kind: Kind, seed: string): Drawing {
  return kinds[kind](random(seedFrom(`${kind}:${seed}`)));
}
