/**
 * More candidate forms for entry glyphs, from a wider search for variety.
 * Glyph studies only: prototypes for choosing a direction. Each draws into a
 * 200-unit box centered on (100, 100), like the forms in forms.ts.
 */
import type { Detail, Drawing } from "./forms";
import type { Pt } from "./geometry";
import { circle, dots, fit, nums, polyline, rotate, segments, smooth } from "./geometry";

type Rng = {
  next: () => number;
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
};

const TAU = Math.PI * 2;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const pick = <T>(rng: Rng, list: T[]) => list[Math.floor(rng.next() * list.length)];

/* ------------------------------------------------------------------ */
/* Rosette: a spirograph curve (a small circle rolling inside a large  */
/* one), with a lighter second pass inside it, like guilloché.         */
/* ------------------------------------------------------------------ */

export function rosette(rng: Rng, detail: Detail): Drawing {
  let R = 0;
  let r = 0;
  // Keep the number of petals between 5 and 11, so the figure reads clearly.
  do {
    R = rng.int(5, 13);
    r = rng.int(2, R - 2);
  } while (R / gcd(R, r) < 5 || R / gcd(R, r) > 11);
  const g = gcd(R, r);
  const d = r * rng.range(0.6, 1.35);
  const curve = (pen: number, turn: number) => {
    const end = (TAU * r) / g;
    const n = Math.min(420, Math.round(14 * (R / g + (R - r) / g)));
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * end;
      const p: Pt = [
        (R - r) * Math.cos(t) + pen * Math.cos(((R - r) / r) * t),
        (R - r) * Math.sin(t) - pen * Math.sin(((R - r) / r) * t),
      ];
      return rotate(p, turn, [0, 0]);
    });
  };
  const outer = curve(d, 0);
  const inner = curve(d * rng.range(0.35, 0.6), Math.PI / (R / g));
  const [a, b] = fit([outer, inner], 174);
  const second = detail === "large" || rng.next() < 0.6;
  return {
    body: `<path d="${smooth(a, true)}" opacity=".8"/>` + (second ? `<path d="${smooth(b, true)}" opacity=".5"/>` : ""),
    silhouette: `<circle cx="100" cy="100" r="80" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Knot: a torus knot drawn as a band of a few strands, seen tilted.   */
/* ------------------------------------------------------------------ */

export function knot(rng: Rng, detail: Detail): Drawing {
  const [p, q] = pick(rng, [
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
    [3, 2],
    [5, 2],
    [4, 3],
  ]);
  const tube = rng.range(0.3, 0.42);
  const tilt = rng.range(0.25, 0.75);
  const strands = detail === "large" ? 5 : 3;
  const spread = rng.range(0.18, 0.32);
  const n = Math.min(240, 34 * Math.max(p, q));
  const lines = Array.from({ length: strands }, (_, s) => {
    const off = ((s / (strands - 1)) * 2 - 1) * spread;
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU;
      const [phi, theta] = [p * t, q * t + off];
      const ring = 1 + tube * Math.cos(theta);
      const [x, y, z] = [ring * Math.cos(phi), ring * Math.sin(phi), tube * Math.sin(theta)];
      return [x, y * Math.cos(tilt) - z * Math.sin(tilt)] as Pt;
    });
  });
  const turn = rng.range(0, TAU);
  const placed = fit(lines, 172).map((g) => g.map((pt) => rotate(pt, turn)));
  return {
    body: `<path d="${placed.map((g) => smooth(g, true)).join("")}" opacity=".85"/>`,
    silhouette: `<path d="${smooth(placed[0], true)}" stroke="#000" stroke-width="10"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Terrain: contour lines of a small island with a few peaks, found    */
/* with marching squares.                                              */
/* ------------------------------------------------------------------ */

export function terrain(rng: Rng, detail: Detail): Drawing {
  const peaks = Array.from({ length: rng.int(2, 4) }, (_, i) => ({
    x: rng.range(-0.42, 0.42),
    y: rng.range(-0.42, 0.42),
    a: i === 0 ? 1 : rng.range(0.4, 0.9),
    s: rng.range(0.2, 0.4),
  }));
  const ridge = { k: rng.int(2, 4), a: rng.range(0.05, 0.15), p: rng.range(0, TAU) };
  const field = (x: number, y: number) => {
    let v = 0;
    for (const p of peaks) v += p.a * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / p.s ** 2);
    // A low plateau with an uneven shore holds the peaks together, and the
    // land falls to the sea before the edge of the grid, so every contour closes.
    const r = Math.hypot(x, y) * (1 + ridge.a * Math.sin(ridge.k * Math.atan2(y, x) + ridge.p));
    return (v + 0.35 * Math.exp(-(r * r) / 0.3)) * Math.max(0, 1 - (r / 0.92) ** 4);
  };

  const G = detail === "large" ? 56 : 40;
  const at = (i: number) => -1 + (2 * i) / G;
  const V = Array.from({ length: G + 1 }, (_, j) => Array.from({ length: G + 1 }, (_, i) => field(at(i), at(j))));
  const top = Math.max(...V.flat());
  const levels = detail === "large" ? 13 : 9;

  const contours: Pt[][] = [];
  for (let k = 0; k < levels; k++) {
    const L = top * (0.06 + (0.9 * k) / levels);
    // Where the contour crosses each grid edge, keyed by the edge.
    const point = (key: string): Pt => {
      const [kind, si, sj] = key.split(",");
      const [i, j] = [+si, +sj];
      const [v0, v1] = kind === "h" ? [V[j][i], V[j][i + 1]] : [V[j][i], V[j + 1][i]];
      const f = (L - v0) / (v1 - v0);
      return kind === "h" ? [at(i + f), at(j)] : [at(i), at(j + f)];
    };
    const links = new Map<string, string[]>();
    const link = (a: string, b: string) => {
      links.set(a, [...(links.get(a) ?? []), b]);
      links.set(b, [...(links.get(b) ?? []), a]);
    };
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const c =
          (V[j][i] >= L ? 8 : 0) | (V[j][i + 1] >= L ? 4 : 0) | (V[j + 1][i + 1] >= L ? 2 : 0) | (V[j + 1][i] >= L ? 1 : 0);
        const T = `h,${i},${j}`;
        const B = `h,${i},${j + 1}`;
        const Lf = `v,${i},${j}`;
        const Rt = `v,${i + 1},${j}`;
        const table: Record<number, [string, string][]> = {
          1: [[Lf, B]], 2: [[B, Rt]], 3: [[Lf, Rt]], 4: [[T, Rt]], 5: [[Lf, T], [B, Rt]],
          6: [[T, B]], 7: [[Lf, T]], 8: [[Lf, T]], 9: [[T, B]], 10: [[Lf, B], [T, Rt]],
          11: [[T, Rt]], 12: [[Lf, Rt]], 13: [[B, Rt]], 14: [[Lf, B]],
        };
        for (const [a, b] of table[c] ?? []) link(a, b);
      }
    // Walk the links into lines.
    const used = new Set<string>();
    for (const start of links.keys()) {
      if (used.has(start)) continue;
      const chain = [start];
      used.add(start);
      let cur = start;
      for (;;) {
        const next = links.get(cur)!.find((n) => !used.has(n));
        if (!next) break;
        chain.push(next);
        used.add(next);
        cur = next;
      }
      if (chain.length < 6) continue;
      contours.push(chain.filter((_, i) => i % 2 === 0).map(point));
    }
  }
  const paths = fit(contours, 170).map((pts) => smooth(pts, true));
  return {
    body: `<path d="${paths.join("")}" opacity=".8"/>`,
    silhouette: `<circle cx="100" cy="100" r="72" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Orrery: planets on eccentric orbits around a star, some with moons. */
/* ------------------------------------------------------------------ */

export function orrery(rng: Rng, detail: Detail): Drawing {
  const count = rng.int(3, detail === "large" ? 6 : 5);
  const lean = rng.range(0.38, 1); // how open the orbits look: 1 is straight down on them
  const turn = rng.range(-35, 35);
  let a = rng.range(14, 22);
  let ellipses = "";
  const dotted: Pt[] = [];
  const planets: Pt[] = [];
  const moons: string[] = [];
  const dottedOrbit = rng.int(0, count - 1);
  for (let i = 0; i < count; i++) {
    const e = rng.range(0, 0.28);
    const w = rng.range(0, 360); // which way the orbit's long axis points
    const b = a * Math.sqrt(1 - e * e);
    const wr = (w * Math.PI) / 180;
    // The star sits at one focus, so the orbit's center is off to one side.
    const [cx, cy] = [100 - a * e * Math.cos(wr), 100 - a * e * Math.sin(wr)];
    const pos = (t: number): Pt => rotate([cx + a * Math.cos(t), cy + b * Math.sin(t)], wr, [cx, cy]);
    if (i === dottedOrbit) {
      const n = Math.round(a * 0.9);
      for (let k = 0; k < n; k++) dotted.push(pos((k / n) * TAU));
    } else {
      ellipses += `<ellipse cx="${nums([cx])}" cy="${nums([cy])}" rx="${nums([a])}" ry="${nums([b])}" transform="rotate(${nums([w, cx, cy])})"/>`;
    }
    const planet = pos(rng.range(0, TAU));
    planets.push(planet);
    if (rng.next() < 0.35 && i > 0) moons.push(circle(planet[0], planet[1], rng.range(4, 7)));
    a += rng.range(9, 18);
    if (a > 88) break;
  }
  // Scale so the outermost orbit reaches the edge of the box.
  const k = 88 / (a - 9);
  const place = `translate(100 100) rotate(${nums([turn])}) scale(1 ${lean.toFixed(3)}) scale(${k.toFixed(3)}) translate(-100 -100)`;
  return {
    body:
      `<g transform="${place}">${ellipses}` +
      (moons.length ? `<path d="${moons.join("")}" opacity=".7"/>` : "") +
      `<path class="dot" d="${dots(dotted)}"/>` +
      `<path class="node" d="${dots(planets)}"/>` +
      `<circle cx="100" cy="100" r="3.2" fill="var(--accent)" stroke="none"/><circle cx="100" cy="100" r="6" opacity=".6"/></g>`,
    silhouette: `<circle cx="100" cy="100" r="10" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Phyllotaxis: seeds packed at a fixed turn, as in a sunflower head,  */
/* and joined along one family of spirals.                          */
/* ------------------------------------------------------------------ */

export function phyllotaxis(rng: Rng, detail: Detail): Drawing {
  // The golden angle packs seeds most evenly; nearby angles show spokes or
  // tighter spirals instead.
  const angle = (pick(rng, [137.508, 137.508, 99.502, 151.135]) + rng.range(-0.25, 0.25)) * (Math.PI / 180);
  const n = detail === "large" ? 340 : rng.int(180, 260);
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const r = 86 * Math.sqrt((i + 0.5) / n);
    return [100 + r * Math.cos(i * angle), 100 + r * Math.sin(i * angle)];
  });
  const sizes = [pts.slice(0, n / 3), pts.slice(n / 3, (2 * n) / 3), pts.slice((2 * n) / 3)];
  // Join each seed in the outer three quarters to the one a Fibonacci number
  // of places later, which traces one family of spirals.
  const step = pick(rng, [13, 21, 34]);
  const lines: [Pt, Pt][] = [];
  for (let i = Math.floor(n / 4); i + step < n; i++) lines.push([pts[i], pts[i + step]]);
  const threads = `<path d="${segments(lines)}" opacity=".35"/>`;
  return {
    body:
      threads +
      `<path class="dot" d="${dots(sizes[0])}"/>` +
      `<path class="dot-m" d="${dots(sizes[1])}"/>` +
      `<path class="node" d="${dots(sizes[2])}"/>`,
    silhouette: `<circle cx="100" cy="100" r="90" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Flow: evenly spaced streamlines around a few whirlpools, inside a   */
/* round window.                                                       */
/* ------------------------------------------------------------------ */

export function flow(rng: Rng, detail: Detail): Drawing {
  const swirls = Array.from({ length: rng.int(2, 4) }, () => ({
    x: rng.range(-0.55, 0.55),
    y: rng.range(-0.55, 0.55),
    s: rng.range(0.4, 1) * (rng.next() < 0.5 ? -1 : 1),
    pull: rng.range(-0.25, 0.25), // a little in or out, so some whirlpools spiral
  }));
  const drift = { x: rng.range(-0.15, 0.15), y: rng.range(-0.15, 0.15) };
  const velocity = ([x, y]: Pt): Pt => {
    let [u, v] = [drift.x, drift.y];
    for (const w of swirls) {
      const [dx, dy] = [x - w.x, y - w.y];
      const d2 = dx * dx + dy * dy + 0.02;
      u += (w.s * -dy + w.pull * dx) / d2 * 0.1;
      v += (w.s * dx + w.pull * dy) / d2 * 0.1;
    }
    const len = Math.hypot(u, v) || 1;
    return [u / len, v / len];
  };

  // Lines keep apart by marking the cells of a fine grid they pass through.
  const sep = detail === "large" ? 0.075 : 0.1;
  const cell = sep / 2;
  const owner = new Map<string, number>();
  const keyOf = ([x, y]: Pt) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const blocked = (p: Pt, id: number) => {
    const [cx, cy] = [Math.floor(p[0] / cell), Math.floor(p[1] / cell)];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const o = owner.get(`${cx + i},${cy + j}`);
        if (o !== undefined && o !== id) return true;
      }
    return false;
  };
  const lines: Pt[][] = [];
  const h = 0.012;
  for (let tries = 0; tries < 400 && lines.length < 60; tries++) {
    const a = rng.range(0, TAU);
    const rr = 0.92 * Math.sqrt(rng.next());
    const seed: Pt = [rr * Math.cos(a), rr * Math.sin(a)];
    const id = lines.length;
    if (blocked(seed, id)) continue;
    const grow = (dir: number) => {
      const out: Pt[] = [];
      let p = seed;
      for (let i = 0; i < 400; i++) {
        const v = velocity(p);
        p = [p[0] + dir * h * v[0], p[1] + dir * h * v[1]];
        if (Math.hypot(p[0], p[1]) > 0.95 || blocked(p, id)) break;
        out.push(p);
      }
      return out;
    };
    const line = [...grow(-1).reverse(), seed, ...grow(1)];
    if (line.length < 18) continue;
    for (const p of line) owner.set(keyOf(p), id);
    lines.push(line);
  }
  const d = lines
    .map((l) => smooth(l.filter((_, i) => i % 4 === 0 || i === l.length - 1).map(([x, y]) => [100 + x * 90, 100 + y * 90] as Pt)))
    .join("");
  return {
    body: `<path d="${d}" opacity=".8"/>`,
    silhouette: `<circle cx="100" cy="100" r="86" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Moiré: two sets of rings with nearby centers; where they overlap,   */
/* their interference draws broad soft bands.                          */
/* ------------------------------------------------------------------ */

export function moire(rng: Rng, detail: Detail): Drawing {
  const count = detail === "large" ? 18 : 12;
  const gap = 72 / count;
  const shift = rng.range(0.25, 0.6) * 72;
  const a = rng.range(0, TAU);
  const A: Pt = [100 - (Math.cos(a) * shift) / 2, 100 - (Math.sin(a) * shift) / 2];
  const B: Pt = [100 + (Math.cos(a) * shift) / 2, 100 + (Math.sin(a) * shift) / 2];
  const ratio = rng.range(0.85, 1.15); // the second set's spacing against the first
  const set = ([x, y]: Pt, step: number) =>
    Array.from({ length: count }, (_, i) => circle(x, y, (i + 1) * step)).join("");
  return {
    body: `<path d="${set(A, gap)}" opacity=".8"/><path d="${set(B, gap * ratio)}" opacity=".8"/>`,
    silhouette: `<circle cx="100" cy="100" r="80" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Star chart: a patch of sky in a round frame with a coordinate grid, */
/* its stars in three sizes and one figure joining the bright ones.    */
/* ------------------------------------------------------------------ */

export function chart(rng: Rng, detail: Detail): Drawing {
  const R = 84;
  const grid =
    circle(100, 100, R) +
    `M${nums([100 - R, 100])}h${nums([2 * R])}M${nums([100, 100 - R])}v${nums([2 * R])}`;
  // Lines of declination as arcs bowing through the frame.
  const bows: string[] = [];
  for (const f of [-0.55, 0.55]) {
    const ry = Math.abs(f) * R * 1.6;
    bows.push(`M${nums([100 - R * 0.86, 100 + f * R * 0.6])}A${nums([R * 1.2, ry, 0, 0, f > 0 ? 0 : 1, 100 + R * 0.86, 100 + f * R * 0.6])}`);
  }
  const stars: Pt[] = [];
  const count = detail === "large" ? 90 : 60;
  // A loose band of stars, like a stretch of the Milky Way, plus scattered ones.
  const band = rng.range(0, Math.PI);
  while (stars.length < count) {
    const p: Pt = [rng.range(-1, 1) * R, rng.range(-1, 1) * R];
    const along = Math.abs(-Math.sin(band) * p[0] + Math.cos(band) * p[1]) / R;
    if (Math.hypot(p[0], p[1]) < R - 4 && rng.next() > along * 1.4) stars.push([100 + p[0], 100 + p[1]]);
  }
  const bright = stars.slice(0, rng.int(5, 8));
  const middle = stars.slice(8, 26);
  const faint = stars.slice(26);
  // Join the bright stars in the order a nearest-neighbor walk visits them.
  const order = [bright[0]];
  const left = bright.slice(1);
  while (left.length) {
    const last = order[order.length - 1];
    left.sort((p, q) => Math.hypot(p[0] - last[0], p[1] - last[1]) - Math.hypot(q[0] - last[0], q[1] - last[1]));
    order.push(left.shift()!);
  }
  return {
    body:
      `<path d="${grid}${bows.join("")}" opacity=".35"/>` +
      `<path d="${polyline(order)}" opacity=".75"/>` +
      `<path class="dot" d="${dots(faint)}" opacity=".7"/>` +
      `<path class="dot-m" d="${dots(middle)}"/>` +
      `<path class="node" d="${dots(bright)}"/>`,
    silhouette: `<circle cx="100" cy="100" r="${R + 3}" fill="#000"/>`,
  };
}
