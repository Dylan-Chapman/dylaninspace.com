/**
 * Candidate forms for entry glyphs, each drawn from a seed. Glyph studies
 * only: these are prototypes for choosing a direction, not the production
 * glyph.
 *
 * Every form draws into a 200-unit box centered on (100, 100) and returns:
 * - body: SVG elements drawn in currentColor
 * - silhouette: black shapes that cover the drawing, used to hide the back of
 *   an orbit where it passes behind
 */
import type { Pt } from "./geometry";
import { circle, dots, fit, nums, polyline, ringPoints, rotate, segments, smooth } from "./geometry";

type Rng = {
  next: () => number;
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
};

/** Small glyphs (the archive, lists) draw fewer lines than large ones (the hero). */
export type Detail = "small" | "large";

export interface Drawing {
  body: string;
  silhouette: string;
}

const TAU = Math.PI * 2;
const pick = <T>(rng: Rng, list: T[]) => list[Math.floor(rng.next() * list.length)];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/* ------------------------------------------------------------------ */
/* Ribbon: many parallel strands following a wandering closed loop,    */
/* twisting where the strands pinch together.                          */
/* ------------------------------------------------------------------ */

export function ribbon(rng: Rng, detail: Detail): Drawing {
  // The loop's center line: a base shape with a few higher harmonics added.
  // Most are a plain loop; some cross themselves as a figure eight, and some
  // fold back into a small inner loop (a limaçon).
  const shape = rng.next();
  const squash = rng.range(0.6, 1);
  const fold = rng.range(0.15, 0.35);
  const base = (t: number): Pt => {
    if (shape < 0.55) return [Math.cos(t), squash * Math.sin(t)];
    if (shape < 0.75) return [Math.cos(t), squash * 0.7 * Math.sin(2 * t)];
    const r = fold + Math.cos(t);
    return [r * Math.cos(t), r * Math.sin(t)];
  };
  const harmonics = Array.from({ length: rng.int(2, 3) }, (_, i) => {
    const k = i + 2 + (rng.next() < 0.3 ? 1 : 0);
    const amp = rng.range(0.22, 0.42) / Math.pow(i + 1, 0.6);
    return {
      k,
      ax: amp * rng.range(0.6, 1),
      ay: amp * rng.range(0.6, 1),
      px: rng.range(0, TAU),
      py: rng.range(0, TAU),
    };
  });
  // The loop slows to a corner where the harmonics move as fast as the base
  // shape and against it, so their total speed is kept well below the base
  // shape's slowest point and every bend stays round.
  let slowest = Infinity;
  for (let i = 0; i < 360; i++) {
    const t = (i / 360) * TAU;
    const [a, b] = [base(t), base(t + 1e-4)];
    slowest = Math.min(slowest, Math.hypot(b[0] - a[0], b[1] - a[1]) / 1e-4);
  }
  const speed = harmonics.reduce((s, h) => s + h.k * Math.max(h.ax, h.ay), 0);
  const most = rng.range(0.5, 0.8) * slowest;
  if (speed > most)
    for (const h of harmonics) {
      h.ax *= most / speed;
      h.ay *= most / speed;
    }
  const center = (t: number): Pt => {
    let [x, y] = base(t);
    for (const h of harmonics) {
      x += h.ax * Math.cos(h.k * t + h.px);
      y += h.ay * Math.sin(h.k * t + h.py);
    }
    return [x, y];
  };

  const samples = 360;
  const raw = Array.from({ length: samples }, (_, i) => center((i / samples) * TAU));
  const width = rng.range(15, 20);
  // Leave room around the loop for the band's half-width.
  const [line] = fit([raw], 172 - 2 * width);

  // The band turns over m times around the loop; where cos(m·t + φ) passes
  // zero, every strand meets at the center line and the band looks twisted.
  const turns = rng.int(2, 3);
  const phase = rng.range(0, TAU);
  const swell = { k: rng.int(1, 2), p: rng.range(0, TAU) };
  const strands = detail === "large" ? 18 : 11;
  const curl = rng.range(1.25, 1.57); // how far around the tube the strip reaches
  const step = detail === "large" ? 5 : 6; // the smooth curve needs only some of the points

  const at = (i: number) => line[((i % samples) + samples) % samples];
  const normals = line.map((_, i) => {
    const [a, b] = [at(i - 1), at(i + 1)];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len] as Pt;
  });
  // On a tight bend a wide band would fold into a cusp, so it narrows there,
  // to a little less than the bend's radius. Smoothing the limit keeps the
  // narrowing gradual.
  const radius = line.map((_, i) => {
    const [a, b, c] = [at(i - 4), at(i), at(i + 4)];
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    const sides = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) * Math.hypot(c[0] - a[0], c[1] - a[1]);
    return area ? sides / (2 * area) : Infinity;
  });
  const limit = radius.map((_, i) => {
    let m = Infinity;
    for (let j = -18; j <= 18; j++) m = Math.min(m, radius[(i + j + samples) % samples] * (1 + Math.abs(j) / 12));
    return m * 0.85;
  });

  const paths: string[] = [];
  for (let s = 0; s < strands; s++) {
    // The band is a curved strip, part of a tube around the loop, and it
    // turns around the loop's center line as it goes. Seen from the front,
    // each strand sits at the sine of its angle around the tube, so strands
    // spread apart where the strip faces the viewer and cross each other
    // where it turns edge-on.
    const angle = ((s / (strands - 1)) * 2 - 1) * curl;
    const pts: Pt[] = [];
    for (let i = 0; i < samples; i += step) {
      const t = (i / samples) * TAU;
      const full = width * (0.65 + 0.35 * Math.sin(swell.k * t + swell.p));
      const w = Math.min(full, limit[i]) * Math.sin(turns * t + phase + angle);
      pts.push([line[i][0] + normals[i][0] * w, line[i][1] + normals[i][1] * w]);
    }
    paths.push(smooth(pts, true));
  }

  const spine = smooth(line.filter((_, i) => i % step === 0), true);
  return {
    body: `<path d="${paths.join("")}" opacity=".85"/>`,
    silhouette: `<path d="${spine}" stroke="#000" stroke-width="${nums([width * 2 + 4])}"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* String art: straight threads between two rims, like string pulled  */
/* between two hoops and twisted, so the threads draw a waist.         */
/* ------------------------------------------------------------------ */

export function chords(rng: Rng, detail: Detail): Drawing {
  const n = detail === "large" ? 120 : 84;
  const lower = rng.range(0.75, 1.1); // the second hoop's size against the first
  const height = rng.range(0.8, 1.3);
  // Twisting the hoops apart by close to half a turn pinches the threads
  // into a narrow waist; less leaves a wide one.
  const twist = rng.range(0.55, 0.92) * Math.PI;
  const wobble = { k: rng.int(2, 3), a: rng.range(0, 0.12), p: rng.range(0, TAU) };
  const hoop = (t: number, r: number, z: number, sign: number): number[] => {
    const rr = r * (1 + sign * wobble.a * Math.sin(wobble.k * t + wobble.p));
    return [rr * Math.cos(t), rr * Math.sin(t), z];
  };

  // Seen from a little above, then turned on the page.
  const tip = rng.range(0.25, 0.65);
  const turn = (rng.next() < 0.5 ? Math.PI / 2 : 0) + rng.range(-0.35, 0.35);
  const view = ([x, y, z]: number[]): Pt => [x, -(y * Math.sin(tip) + z * Math.cos(tip))];

  const threads: [Pt, Pt][] = [];
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const a = view(hoop(t, 1, height / 2, 1));
    const b = view(hoop(t + twist, lower, -height / 2, -1));
    threads.push([a, b]);
    if (i % 2 === 0) top.push(a), bottom.push(b);
  }
  const flat = threads.flat();
  const [ends, topFit, bottomFit] = fit([flat, top, bottom], 172).map((g) => g.map((p) => rotate(p, turn)));
  const pairs = threads.map((_, i) => [ends[2 * i], ends[2 * i + 1]] as [Pt, Pt]);
  const hoops = smooth(topFit, true) + smooth(bottomFit, true);

  return {
    body: `<path d="${segments(pairs)}" opacity=".55"/><path d="${hoops}" opacity=".9"/>`,
    silhouette: `<path d="${hoops}" fill="#000" stroke="#000" stroke-width="6"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Diagram: a wireframe sphere, an overlapping circle with the overlap  */
/* hatched, and a dotted line with nodes, like a figure in an old       */
/* geometry text.                                                      */
/* ------------------------------------------------------------------ */

export function diagram(rng: Rng, detail: Detail, id: string): Drawing {
  const R = rng.range(30, 36);
  const gap = rng.range(0.85, 1.25) * R; // distance between the two centers
  const R2 = R * rng.range(0.85, 1.05);
  const tail = rng.range(26, 40); // the dotted line beyond the second circle
  const span = R + gap + R2 + tail;
  const left = 100 - span / 2 + R * 0.15;
  const A: Pt = [left + R, 100];
  const B: Pt = [A[0] + gap, 100];
  const end: Pt = [B[0] + R2 + tail, 100];

  // Sphere: the pole leans toward the viewer by `lean` and sideways by `roll`.
  const lean = rng.range(0.3, 0.6);
  const roll = rng.range(-0.5, 0.5);
  const pole = [Math.sin(roll) * Math.cos(lean), -Math.cos(roll) * Math.cos(lean), Math.sin(lean)];
  const norm = (v: number[]) => {
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  const cross = (u: number[], v: number[]) => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const e1 = norm(cross(pole, [0, 0, 1]));
  const e2 = cross(pole, e1);
  // A circle on the sphere with normal n, seen from the front, is an ellipse
  // whose long axis is perpendicular to n's direction on the page.
  const ellipse = (cx: number, cy: number, r: number, n: number[]) => {
    const rot = (Math.atan2(n[1], n[0]) * 180) / Math.PI + 90;
    return `<ellipse cx="${nums([cx])}" cy="${nums([cy])}" rx="${nums([r])}" ry="${nums([
      r * Math.abs(n[2]),
    ])}" transform="rotate(${nums([rot, cx, cy])})"/>`;
  };
  const meridians = detail === "large" ? 6 : 4;
  let sphere = "";
  for (let j = 0; j < meridians; j++) {
    const l = (j / meridians) * Math.PI;
    const n = [0, 1, 2].map((k) => Math.cos(l) * e1[k] + Math.sin(l) * e2[k]);
    sphere += ellipse(A[0], A[1], R, n);
  }
  for (const lat of [-0.9, -0.45, 0, 0.45, 0.9].slice(detail === "large" ? 0 : 1, detail === "large" ? 5 : 4)) {
    const c = [A[0] + pole[0] * R * Math.sin(lat), A[1] + pole[1] * R * Math.sin(lat)];
    sphere += ellipse(c[0], c[1], R * Math.cos(lat), pole);
  }

  // The overlap of the sphere and the second circle, hatched.
  const hatchAngle = rng.range(0.6, 1.0);
  const hatch: [Pt, Pt][] = [];
  const spacing = 2.4;
  for (let k = -R; k <= R; k += spacing) {
    const mid: Pt = [(A[0] + B[0]) / 2 + k, 100];
    const dir: Pt = [Math.cos(hatchAngle) * R, Math.sin(hatchAngle) * R];
    hatch.push([
      [mid[0] - dir[0], mid[1] - dir[1]],
      [mid[0] + dir[0], mid[1] + dir[1]],
    ]);
  }

  // A dotted line through both centers, with nodes.
  const along = (x0: number, x1: number, step: number): Pt[] =>
    Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => [x0 + i * step, 100] as Pt);
  const dotted = [...along(A[0] - R - 6, A[0] - R - 2, 3), ...along(B[0] + R2 + 3, end[0] - 3, 3)];
  const nodes: Pt[] = [A, B, end];
  if (rng.next() < 0.6) nodes.push([B[0] + R2, 100]);
  const outer = rng.next() < 0.5;
  const outerDots = outer ? ringPoints(B[0], B[1], R2 + tail * 0.55, Math.round((R2 + tail * 0.55) * 1.6), 0) : [];

  const angle = rng.range(-0.45, 0.45) + (rng.next() < 0.25 ? Math.PI / 2 : 0);
  const deg = (angle * 180) / Math.PI;
  // Turn the figure, then scale it so it fills the box and center it.
  const reach = Math.max(R, R2, outer ? R2 + tail * 0.55 : 0);
  const box = { x0: A[0] - R - 9, x1: outer ? Math.max(end[0], B[0] + reach) : end[0], y0: 100 - reach, y1: 100 + reach };
  const [cx, cy] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const corners = [
    [box.x0, box.y0],
    [box.x1, box.y0],
    [box.x0, box.y1],
    [box.x1, box.y1],
  ].map(([x, y]) => rotate([x, y], angle, [cx, cy]));
  const extent = Math.max(
    Math.max(...corners.map((p) => p[0])) - Math.min(...corners.map((p) => p[0])),
    Math.max(...corners.map((p) => p[1])) - Math.min(...corners.map((p) => p[1])),
  );
  const place = `translate(100 100) rotate(${nums([deg])}) scale(${(176 / extent).toFixed(3)}) translate(${nums([-cx, -cy])})`;
  const body =
    `<defs><clipPath id="${id}-a"><circle cx="${nums([A[0]])}" cy="100" r="${nums([R])}"/></clipPath>` +
    `<clipPath id="${id}-b"><circle cx="${nums([B[0]])}" cy="100" r="${nums([R2])}"/></clipPath></defs>` +
    `<g transform="${place}">` +
    `<circle cx="${nums([A[0]])}" cy="100" r="${nums([R])}"/>` +
    `<g opacity=".75">${sphere}</g>` +
    `<circle cx="${nums([B[0]])}" cy="100" r="${nums([R2])}"/>` +
    `<g clip-path="url(#${id}-a)"><path clip-path="url(#${id}-b)" d="${segments(hatch)}" opacity=".7"/></g>` +
    `<path class="dot" d="${dots([...dotted, ...outerDots])}" opacity=".8"/>` +
    `<path d="M${nums([A[0] - R - 9, 100])}h${nums([end[0] - A[0] + R + 9])}" opacity=".35"/>` +
    nodes
      .map((p, i) => `<circle cx="${nums([p[0]])}" cy="100" r="${i === 2 ? 2.4 : 1.6}" fill="currentColor" stroke="none"/>`)
      .join("") +
    `</g>`;
  const silhouette =
    `<g transform="${place}" fill="#000">` +
    `<circle cx="${nums([A[0]])}" cy="100" r="${nums([R + 3])}"/>` +
    `<circle cx="${nums([B[0]])}" cy="100" r="${nums([R2 + 3])}"/></g>`;
  return { body, silhouette };
}

/* ------------------------------------------------------------------ */
/* Cells: small radiolarian-like cells with spokes and dotted rims,    */
/* linked by threads.                                                  */
/* ------------------------------------------------------------------ */

export function cells(rng: Rng, detail: Detail): Drawing {
  const count = rng.int(2, 4);
  const placed: { c: Pt; r: number; style: number }[] = [];
  let dir = rng.range(0, TAU);
  for (let i = 0; i < count; i++) {
    const r = i === 0 ? rng.range(26, 34) : rng.range(12, 22);
    if (i === 0) placed.push({ c: [0, 0], r, style: rng.int(0, 2) });
    else {
      // Place each cell beside an earlier one, turning a little each time,
      // and skip spots that would overlap another cell.
      for (let attempt = 0; attempt < 12; attempt++) {
        const from = placed[rng.int(0, placed.length - 1)];
        const d = from.r + r + rng.range(14, 26);
        const c: Pt = [from.c[0] + Math.cos(dir) * d, from.c[1] + Math.sin(dir) * d];
        const clear = placed.every((p) => Math.hypot(p.c[0] - c[0], p.c[1] - c[1]) > p.r + r + 12);
        if (clear) {
          placed.push({ c, r, style: rng.int(0, 2) });
          break;
        }
        dir += rng.range(0.6, 1.4) * (rng.next() < 0.5 ? -1 : 1);
      }
    }
    dir += rng.range(-1.1, 1.1);
  }

  // Fit the cells and a margin for their spines into the box.
  const extents: Pt[] = placed.flatMap((p) => [
    [p.c[0] - p.r * 1.35, p.c[1] - p.r * 1.35],
    [p.c[0] + p.r * 1.35, p.c[1] + p.r * 1.35],
  ]);
  const fitted = fit([extents, placed.map((p) => p.c)], 176);
  const k = (fitted[0][1][0] - fitted[0][0][0]) / (placed[0].r * 2.7);
  const cellsAt = placed.map((p, i) => ({ c: fitted[1][i], r: p.r * k, style: p.style }));

  let lines = "";
  let faint = "";
  const dotPts: Pt[] = [];
  const nodes: Pt[] = [];
  const rich = detail === "large";

  for (const { c, r, style } of cellsAt) {
    const [x, y] = c;
    const spokes = Math.round(r / (rich ? 2.2 : 3)) + 4;
    const start = rng.range(0, TAU);
    lines += circle(x, y, r);
    if (style === 0) {
      // A wheel: an inner ring joined to the rim by spokes, with short spines.
      const inner = r * rng.range(0.32, 0.45);
      lines += circle(x, y, inner);
      const a = ringPoints(x, y, inner, spokes, start);
      const b = ringPoints(x, y, r, spokes, start);
      lines += segments(a.map((p, i) => [p, b[i]]));
      const tips = ringPoints(x, y, r * 1.22, spokes, start);
      faint += segments(b.map((p, i) => [p, tips[i]]));
      dotPts.push(...tips);
    } else if (style === 1) {
      // A lattice: rings of pores inside the rim.
      const pores = Math.max(6, Math.round(spokes * 0.75));
      for (const [ring, size] of [
        [0.62, 0.16],
        [0.0, 0.2],
      ] as const) {
        const centers = ring ? ringPoints(x, y, r * ring, pores, start) : [c];
        for (const p of centers) lines += circle(p[0], p[1], r * size);
      }
      dotPts.push(...ringPoints(x, y, r * 1.14, Math.round(r * 1.1), start));
    } else {
      // A star: long and short spines through a dotted rim.
      const inner = r * 0.5;
      faint += circle(x, y, inner);
      const n = spokes + (spokes % 2);
      const from = ringPoints(x, y, r * 0.12, n, start);
      const to = Array.from({ length: n }, (_, i) => {
        const a = start + (i / n) * TAU;
        const len = i % 2 ? r * 0.94 : r * 1.3;
        return [x + Math.cos(a) * len, y + Math.sin(a) * len] as Pt;
      });
      lines += segments(from.map((p, i) => [p, to[i]]));
      nodes.push(...to.filter((_, i) => i % 2 === 0));
      dotPts.push(...ringPoints(x, y, r * 0.75, Math.round(r * 0.9), start));
    }
  }

  // Threads between cells, from rim to rim, with a node halfway.
  for (let i = 1; i < cellsAt.length; i++) {
    const p = cellsAt[i];
    const q = cellsAt.reduce(
      (best, o, j) => (j < i && Math.hypot(o.c[0] - p.c[0], o.c[1] - p.c[1]) < best.d ? { o, d: Math.hypot(o.c[0] - p.c[0], o.c[1] - p.c[1]) } : best),
      { o: cellsAt[0], d: Infinity },
    ).o;
    const [dx, dy] = [q.c[0] - p.c[0], q.c[1] - p.c[1]];
    const len = Math.hypot(dx, dy);
    const [ux, uy] = [dx / len, dy / len];
    const a: Pt = [p.c[0] + ux * p.r * 1.05, p.c[1] + uy * p.r * 1.05];
    const b: Pt = [q.c[0] - ux * q.r * 1.05, q.c[1] - uy * q.r * 1.05];
    lines += segments([[a, b]]);
    nodes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }

  return {
    body:
      `<path d="${lines}" opacity=".9"/>` +
      (faint ? `<path d="${faint}" opacity=".5"/>` : "") +
      `<path class="dot" d="${dots(dotPts)}" opacity=".85"/>` +
      `<path class="node" d="${dots(nodes)}"/>`,
    silhouette: `<g fill="#000">${cellsAt.map(({ c, r }) => `<circle cx="${nums([c[0]])}" cy="${nums([c[1]])}" r="${nums([r * 1.2])}"/>`).join("")}</g>`,
  };
}

/* ------------------------------------------------------------------ */
/* Contour rings: the current production glyph, drawn with smooth      */
/* curves through fewer points.                                        */
/* ------------------------------------------------------------------ */

export function rings(rng: Rng, detail: Detail): Drawing {
  const count = detail === "large" ? 20 : 12;
  const harmonics = Array.from({ length: rng.int(3, 5) }, (_, i) => ({
    k: i + 2,
    amp: rng.range(0.05, 0.22) / (i * 0.6 + 1),
    phase: rng.range(0, TAU),
    drift: rng.range(-0.9, 0.9),
  }));
  const twist = rng.range(-0.6, 0.6);
  const offset = { x: rng.range(-8, 8), y: rng.range(-8, 8) };
  const ring = (t: number) => {
    const base = 14 + t * 64;
    const steps = 40;
    return Array.from({ length: steps }, (_, s) => {
      const a = (s / steps) * TAU;
      let r = 1;
      for (const h of harmonics) r += h.amp * Math.sin(h.k * a + h.phase + h.drift * t * Math.PI + twist * t);
      return [100 + offset.x * (1 - t) + base * r * Math.cos(a), 100 + offset.y * (1 - t) + base * r * Math.sin(a)] as Pt;
    });
  };
  const all = Array.from({ length: count }, (_, i) => ring(i / (count - 1)));
  const body = all
    .map((pts, i) => `<path d="${smooth(pts, true)}" opacity="${nums([0.45 + (0.55 * i) / count])}"/>`)
    .join("");
  return {
    body,
    silhouette: `<path d="${smooth(all[count - 1], true)}" fill="#000" stroke="#000" stroke-width="5"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Harmonograph: the trace of two damped pendulums, one swinging the   */
/* pen left and right and one up and down.                             */
/* ------------------------------------------------------------------ */

export function harmonograph(rng: Rng, detail: Detail): Drawing {
  const [fx, fy] = pick(rng, [
    [1, 1],
    [2, 3],
    [3, 2],
    [3, 4],
    [2, 1],
  ]);
  // Each axis has a second, slightly detuned swing, so the figure slowly turns.
  const terms = [
    { f: fx, a: 1, p: rng.range(0, TAU) },
    { f: fx + rng.range(-0.015, 0.015), a: rng.range(0.25, 0.6), p: rng.range(0, TAU) },
    { f: fy, a: 1, p: rng.range(0, TAU) },
    { f: fy + rng.range(-0.015, 0.015), a: rng.range(0.25, 0.6), p: rng.range(0, TAU) },
  ];
  const cycles = detail === "large" ? 36 : 24;
  const fmax = Math.max(fx, fy);
  const T = (cycles * TAU) / fmax;
  // By the end the swing has died down to a fifth or less, so the figure
  // closes in on itself rather than repeating at one size.
  const decay = rng.range(1.5, 2.4) / T;
  const perCycle = 11;
  const steps = Math.round(cycles * perCycle);
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * T;
    const e = Math.exp(-decay * t);
    pts.push([
      e * (terms[0].a * Math.sin(terms[0].f * t + terms[0].p) + terms[1].a * Math.sin(terms[1].f * t + terms[1].p)),
      e * (terms[2].a * Math.sin(terms[2].f * t + terms[2].p) + terms[3].a * Math.sin(terms[3].f * t + terms[3].p)),
    ]);
  }
  const [line] = fit([pts], 172);
  return {
    body: `<path d="${smooth(line)}" opacity=".75"/>`,
    silhouette: `<circle cx="100" cy="100" r="70" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Phase portrait: paths of a van der Pol oscillator spiraling onto    */
/* its limit cycle, a process that settles into keeping itself going.  */
/* ------------------------------------------------------------------ */

export function phase(rng: Rng, detail: Detail): Drawing {
  const mu = rng.range(0.4, 2.2);
  const field = ([x, y]: Pt): Pt => [y, mu * (1 - x * x) * y - x];
  const stepRk = (p: Pt, h: number): Pt => {
    const k1 = field(p);
    const k2 = field([p[0] + (h / 2) * k1[0], p[1] + (h / 2) * k1[1]]);
    const k3 = field([p[0] + (h / 2) * k2[0], p[1] + (h / 2) * k2[1]]);
    const k4 = field([p[0] + h * k3[0], p[1] + h * k3[1]]);
    return [p[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  };
  // Follow a path from p, keeping points about `gap` apart, until it has
  // joined the cycle (when `near` is given) or the time runs out.
  const trace = (p: Pt, time: number, gap = 0.22, near?: Pt[]): Pt[] => {
    const out: Pt[] = [p];
    const h = 0.01;
    let last = p;
    for (let t = 0; t < time; t += h) {
      p = stepRk(p, h);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > gap) {
        out.push(p);
        last = p;
        if (near && t > 0.5 && near.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.06)) break;
      }
    }
    return out;
  };

  // The limit cycle itself: settle first, then trace one lap.
  let p: Pt = [2, 0];
  for (let i = 0; i < 3000; i++) p = stepRk(p, 0.01);
  // One lap is when the angle around the origin has turned a full circle.
  const cycle: Pt[] = [p];
  let turned = 0;
  let last = p;
  while (Math.abs(turned) < TAU) {
    const q = stepRk(p, 0.01);
    let d = Math.atan2(q[1], q[0]) - Math.atan2(p[1], p[0]);
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    turned += d;
    p = q;
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.18) {
      cycle.push(p);
      last = p;
    }
  }

  const outside = detail === "large" ? 8 : 5;
  const inside = detail === "large" ? 3 : 2;
  const start = rng.range(0, TAU);
  const paths: Pt[][] = [];
  const starts: Pt[] = [];
  // Outer starting points sit on a loop just outside the cycle's extent.
  const ext = cycle.reduce((m, q) => [Math.max(m[0], Math.abs(q[0])), Math.max(m[1], Math.abs(q[1]))], [0, 0]);
  for (let i = 0; i < outside; i++) {
    const a = start + (i / outside) * TAU;
    const s: Pt = [Math.cos(a) * ext[0] * 1.5, Math.sin(a) * ext[1] * 1.35];
    starts.push(s);
    paths.push(trace(s, 12, 0.22, cycle));
  }
  for (let i = 0; i < inside; i++) {
    const a = start + 0.7 + (i / inside) * TAU;
    const s: Pt = [Math.cos(a) * 0.2, Math.sin(a) * 0.2];
    starts.push(s);
    paths.push(trace(s, 30, 0.22, cycle));
  }

  const angle = rng.range(0, TAU);
  const fitted = fit([cycle, ...paths, starts], 172).map((g) => g.map((q) => rotate(q, angle)));
  const [cycleFit, ...rest] = fitted;
  const startsFit = rest.pop()!;
  return {
    body:
      `<path d="${rest.map((g) => smooth(g)).join("")}" opacity=".6"/>` +
      `<path d="${smooth(cycleFit.slice(0, -1), true)}" stroke-width="1.1"/>` +
      `<path class="node" d="${dots(startsFit)}" opacity=".8"/>`,
    silhouette: `<path d="${smooth(cycleFit.slice(0, -1), true)}" fill="#000" stroke="#000" stroke-width="8"/>`,
  };
}

