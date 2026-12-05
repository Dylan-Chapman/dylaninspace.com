/**
 * Helpers for drawing glyphs and writing compact SVG path data.
 *
 * Coordinates are rounded to one decimal place. A glyph is drawn in a
 * 200-unit box and shown at most about 400 pixels wide, so a tenth of a unit
 * is a fifth of a pixel at the largest size.
 */

export type Pt = [number, number];

const round1 = (n: number) => Math.round(n * 10) / 10;

/** A number with one decimal place and no leading zero: 0.5 → ".5". */
function num(n: number): string {
  const s = String(round1(n) || 0);
  if (s.startsWith("0.")) return s.slice(1);
  if (s.startsWith("-0.")) return "-" + s.slice(2);
  return s;
}

/**
 * Numbers joined with as few separators as SVG allows: none before a minus
 * sign, and none before a leading dot when the previous number already has one.
 */
export function nums(values: number[]): string {
  let out = "";
  let prev = "";
  for (const v of values) {
    const s = num(v);
    const joins = s[0] === "-" || (s[0] === "." && prev.includes("."));
    if (prev && !joins) out += " ";
    out += s;
    prev = s;
  }
  return out;
}

/**
 * A smooth curve through the points (a Catmull–Rom spline), written as cubic
 * Béziers. Each joint is smooth, so after the first segment every control
 * point can be implied with the short "s" command, which needs four numbers a
 * segment instead of six. Offsets are taken between rounded points, so
 * rounding never adds up along the curve.
 */
export function smooth(points: Pt[], closed = false): string {
  const n = points.length;
  const P = points.map(([x, y]) => [round1(x), round1(y)] as Pt);
  const at = (i: number) =>
    closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const segments = closed ? n : n - 1;
  let cur = P[0];
  let first = "";
  const rest: number[] = [];
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c2: Pt = [
      round1(p2[0] - (p3[0] - p1[0]) / 6),
      round1(p2[1] - (p3[1] - p1[1]) / 6),
    ];
    if (i === 0) {
      const c1: Pt = [
        round1(p1[0] + (p2[0] - p0[0]) / 6),
        round1(p1[1] + (p2[1] - p0[1]) / 6),
      ];
      first =
        "c" +
        nums([
          c1[0] - cur[0],
          c1[1] - cur[1],
          c2[0] - cur[0],
          c2[1] - cur[1],
          p2[0] - cur[0],
          p2[1] - cur[1],
        ]);
    } else {
      rest.push(c2[0] - cur[0], c2[1] - cur[1], p2[0] - cur[0], p2[1] - cur[1]);
    }
    cur = p2;
  }
  return (
    "M" +
    nums(P[0]) +
    first +
    (rest.length ? "s" + nums(rest) : "") +
    (closed ? "z" : "")
  );
}

/** Straight lines through the points, as relative moves. */
export function polyline(points: Pt[], closed = false): string {
  const P = points.map(([x, y]) => [round1(x), round1(y)] as Pt);
  const deltas: number[] = [];
  for (let i = 1; i < P.length; i++) {
    deltas.push(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  }
  return (
    "M" +
    nums(P[0]) +
    (deltas.length ? "l" + nums(deltas) : "") +
    (closed ? "z" : "")
  );
}

/** Separate straight segments, such as spokes or hatching, in one path. */
export function segments(lines: [Pt, Pt][]): string {
  return lines
    .map(([a, b]) => "M" + nums(a) + "l" + nums([b[0] - a[0], b[1] - a[1]]))
    .join("");
}

/**
 * Dots as zero-length strokes with round caps. Drawn with a non-scaling
 * stroke, every dot is the same size on screen whatever the glyph's size.
 */
export function dots(points: Pt[]): string {
  return points.map((p) => "M" + nums(p) + "h0").join("");
}

/** A circle as a path, so it can join other shapes in one element. */
export function circle(cx: number, cy: number, r: number): string {
  return (
    "M" +
    nums([cx - r, cy]) +
    "a" +
    nums([r, r, 0, 1, 0, 2 * r, 0]) +
    "a" +
    nums([r, r, 0, 1, 0, -2 * r, 0]) +
    "z"
  );
}

/** Points evenly spaced around a circle. */
export function ringPoints(
  cx: number,
  cy: number,
  r: number,
  count: number,
  start = 0,
): Pt[] {
  return Array.from({ length: count }, (_, i) => {
    const a = start + (i / count) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
}

/**
 * Scale and move groups of points so that together they fill a square of the
 * given size centered in the 200-unit box, keeping their proportions.
 */
export function fit(groups: Pt[][], size = 168): Pt[][] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const g of groups)
    for (const [x, y] of g) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  const k = size / Math.max(x1 - x0, y1 - y0);
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return groups.map((g) =>
    g.map(([x, y]) => [100 + (x - mx) * k, 100 + (y - my) * k] as Pt),
  );
}

export function rotate(
  [x, y]: Pt,
  angle: number,
  [cx, cy]: Pt = [100, 100],
): Pt {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}

/**
 * Lines where a grid of values crosses a level (marching squares).
 * `values[j][i]` is the value at column i and row j, and `toPoint` turns a
 * possibly fractional grid position into a point. Very short lines are left
 * out, and every other crossing is kept, which is plenty for a smooth curve.
 * A line is closed when it comes back to where it started.
 */
export function contourLines(
  values: number[][],
  level: number,
  toPoint: (i: number, j: number) => Pt,
): { points: Pt[]; closed: boolean }[] {
  const rows = values.length - 1;
  const cols = values[0].length - 1;
  // Where the level crosses each grid edge, keyed by the edge.
  const point = (key: string): Pt => {
    const [kind, si, sj] = key.split(",");
    const [i, j] = [+si, +sj];
    const [v0, v1] =
      kind === "h"
        ? [values[j][i], values[j][i + 1]]
        : [values[j][i], values[j + 1][i]];
    const f = (level - v0) / (v1 - v0);
    return kind === "h" ? toPoint(i + f, j) : toPoint(i, j + f);
  };
  const links = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    links.set(a, [...(links.get(a) ?? []), b]);
    links.set(b, [...(links.get(b) ?? []), a]);
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const V = values;
      const c =
        (V[j][i] >= level ? 8 : 0) |
        (V[j][i + 1] >= level ? 4 : 0) |
        (V[j + 1][i + 1] >= level ? 2 : 0) |
        (V[j + 1][i] >= level ? 1 : 0);
      const T = `h,${i},${j}`;
      const B = `h,${i},${j + 1}`;
      const Lf = `v,${i},${j}`;
      const Rt = `v,${i + 1},${j}`;
      const table: Record<number, [string, string][]> = {
        1: [[Lf, B]],
        2: [[B, Rt]],
        3: [[Lf, Rt]],
        4: [[T, Rt]],
        5: [
          [Lf, T],
          [B, Rt],
        ],
        6: [[T, B]],
        7: [[Lf, T]],
        8: [[Lf, T]],
        9: [[T, B]],
        10: [
          [Lf, B],
          [T, Rt],
        ],
        11: [[T, Rt]],
        12: [[Lf, Rt]],
        13: [[B, Rt]],
        14: [[Lf, B]],
      };
      for (const [a, b] of table[c] ?? []) link(a, b);
    }
  // Walk the links into lines.
  const lines: { points: Pt[]; closed: boolean }[] = [];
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
    const closed = links.get(cur)!.includes(start);
    lines.push({
      points: chain.filter((_, i) => i % 2 === 0).map(point),
      closed,
    });
  }
  return lines;
}
