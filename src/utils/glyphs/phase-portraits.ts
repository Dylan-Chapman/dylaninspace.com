/**
 * Phase portraits: how a dynamical system moves through its states, drawn the
 * way a textbook draws them. Each family is a real system with its parameters
 * taken from the seed.
 *
 * The marks follow the usual conventions:
 * - a filled dot is a stable fixed point or a center, and an open circle is
 *   an unstable fixed point or a saddle
 * - arrows show which way the state moves along a path
 * - separatrices, the paths that divide one kind of motion from another, are
 *   drawn heavier
 * - nullclines, where one of the two quantities stops changing, are dotted
 *
 * Every family takes a `wide` option. Without it, parameters stay in ranges
 * that reliably look good, for glyphs drawn automatically from a slug. With
 * it, the ranges open up and rarer variants appear, which finds more unusual
 * drawings for choosing by hand, along with more that don't work.
 */
import {
  type Detail,
  type Drawing,
  type Rng,
  TAU,
  mix,
  pick,
  scaled,
} from "./drawing";
import {
  circle,
  contourLines,
  dots,
  segments,
  smooth,
  type Pt,
} from "./geometry";

export interface PhaseOptions {
  /** Draw from wider ranges of parameters and rarer variants. */
  wide?: boolean;
}

type Field = (p: Pt) => Pt;
/** A region of the state space: left, bottom, right, top. */
type Box = [number, number, number, number];
type Frame = "none" | "box" | "circle" | "axes";
type Weight = "light" | "main" | "heavy";
type Kind = "stable" | "unstable" | "saddle" | "center";

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Take a number from a narrow range, or from a wider one when `wide` is set.
const ranges =
  (rng: Rng, wide: boolean) =>
  (narrow: [number, number], loose: [number, number]) =>
    wide ? rng.range(...loose) : rng.range(...narrow);

/** One fourth-order Runge–Kutta step. */
function rk4(f: Field, p: Pt, h: number): Pt {
  const k1 = f(p);
  const k2 = f([p[0] + (h / 2) * k1[0], p[1] + (h / 2) * k1[1]]);
  const k3 = f([p[0] + (h / 2) * k2[0], p[1] + (h / 2) * k2[1]]);
  const k4 = f([p[0] + h * k3[0], p[1] + h * k3[1]]);
  return [
    p[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    p[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ];
}

/** The field's derivatives at p, estimated from nearby values. */
function jacobian(f: Field, p: Pt): [number, number, number, number] {
  const e = 1e-5;
  const [ax, ay] = f([p[0] + e, p[1]]);
  const [bx, by] = f([p[0] - e, p[1]]);
  const [cx, cy] = f([p[0], p[1] + e]);
  const [dx, dy] = f([p[0], p[1] - e]);
  return [
    (ax - bx) / (2 * e),
    (cx - dx) / (2 * e),
    (ay - by) / (2 * e),
    (cy - dy) / (2 * e),
  ];
}

function classify(f: Field, p: Pt): Kind {
  const [a, b, c, d] = jacobian(f, p);
  const det = a * d - b * c;
  const trace = a + d;
  if (det < 0) return "saddle";
  if (Math.abs(trace) < 1e-6) return "center";
  return trace < 0 ? "stable" : "unstable";
}

/** A saddle's two directions, each with its rate: negative for the one it attracts along. */
function saddleDirections(f: Field, p: Pt): { rate: number; dir: Pt }[] {
  const [a, b, c, d] = jacobian(f, p);
  const trace = a + d;
  const root = Math.sqrt(trace * trace - 4 * (a * d - b * c));
  return [(trace + root) / 2, (trace - root) / 2].map((rate) => {
    const v: Pt = Math.abs(b) > 1e-9 ? [b, rate - a] : [rate - d, c];
    const n = Math.hypot(...v);
    return { rate, dir: [v[0] / n, v[1] / n] as Pt };
  });
}

/** Where f changes sign on [lo, hi], found by bisection. */
function roots(
  f: (x: number) => number,
  lo: number,
  hi: number,
  steps = 400,
): number[] {
  const found: number[] = [];
  let [x0, f0] = [lo, f(lo)];
  for (let i = 1; i <= steps; i++) {
    const x1 = lo + ((hi - lo) * i) / steps;
    const f1 = f(x1);
    if (f0 === 0) found.push(x0);
    else if (f0 * f1 < 0) {
      let [a, b] = [x0, x1];
      for (let k = 0; k < 50; k++) {
        const m = (a + b) / 2;
        if (f(a) * f(m) <= 0) b = m;
        else a = m;
      }
      found.push((a + b) / 2);
    }
    [x0, f0] = [x1, f1];
  }
  return found;
}

/* ------------------------------------------------------------------ */
/* The drawing surface                                                 */
/* ------------------------------------------------------------------ */

const SIZE = 172; // the state space box fills this square in the 200-unit glyph
const LO = 100 - SIZE / 2;
const HI = 100 + SIZE / 2;
const OPEN = 3.4; // radius of an open circle
const GAP = OPEN + 1.4; // paths stop this far from an open circle's center

/**
 * A drawing of a region of the state space. Paths are added in state
 * coordinates or already mapped to the glyph, then cut to the frame and away
 * from open circles, and finally written out as one SVG body.
 */
function portrait(box: Box, frame: Frame, field?: Field) {
  const [x0, y0, x1, y1] = box;
  const sx = SIZE / (x1 - x0);
  const sy = SIZE / (y1 - y0);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const map = ([x, y]: Pt): Pt => [100 + (x - cx) * sx, 100 - (y - cy) * sy];
  const unmap = ([u, v]: Pt): Pt => [cx + (u - 100) / sx, cy - (v - 100) / sy];

  const stable: Pt[] = [];
  const open: Pt[] = [];
  const sources: Pt[] = [];
  const layers: Record<Weight, string[]> = { light: [], main: [], heavy: [] };
  const arrows: [Pt, Pt][] = [];
  const dotted: Pt[] = [];
  const scatter: Pt[] = [];

  const inFrame = ([u, v]: Pt) =>
    frame === "circle"
      ? Math.hypot(u - 100, v - 100) <= SIZE / 2
      : frame === "none"
        ? u >= -6 && u <= 206 && v >= -6 && v <= 206
        : u >= LO && u <= HI && v >= LO && v <= HI;
  const keep = (s: Pt) => inFrame(s) && open.every((o) => dist(s, o) > GAP);

  // The boundary point between an outside point and an inside one.
  const edge = (out: Pt, inside: Pt): Pt => {
    let [a, b] = [inside, out];
    for (let k = 0; k < 14; k++) {
      const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (keep(m)) a = m;
      else b = m;
    }
    return a;
  };

  // Cut a path into the runs that are kept, ending each run on the boundary.
  const clip = (
    pts: Pt[],
    closed: boolean,
  ): { runs: Pt[][]; whole: boolean } => {
    const firstOut = pts.findIndex((p) => !keep(p));
    if (firstOut < 0) return { runs: [pts], whole: closed };
    const P = closed
      ? [...pts.slice(firstOut), ...pts.slice(0, firstOut), pts[firstOut]]
      : pts;
    const runs: Pt[][] = [];
    let cur: Pt[] | null = null;
    for (let i = 0; i < P.length; i++) {
      if (keep(P[i])) {
        if (!cur) cur = i > 0 ? [edge(P[i - 1], P[i])] : [];
        cur.push(P[i]);
      } else if (cur) {
        cur.push(edge(P[i], P[i - 1]));
        runs.push(cur);
        cur = null;
      }
    }
    if (cur) runs.push(cur);
    return {
      runs: runs.filter((r) => r.length > 1 && length(r) > 2),
      whole: false,
    };
  };

  const length = (pts: Pt[]) =>
    pts.slice(1).reduce((n, p, i) => n + dist(p, pts[i]), 0);

  // An arrowhead partway along a path, pointing the way the path runs.
  const arrowAt = (pts: Pt[], fraction: number) => {
    let target = length(pts) * fraction;
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i - 1], pts[i]);
      if (d >= target && d > 0) {
        const t = target / d;
        const [a, b] = [pts[i - 1], pts[i]];
        const tip: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
        for (const turn of [0.45, -0.45]) {
          const [c, s] = [Math.cos(turn), Math.sin(turn)];
          arrows.push([
            tip,
            [
              tip[0] - 4.2 * (ux * c - uy * s),
              tip[1] - 4.2 * (ux * s + uy * c),
            ],
          ]);
        }
        return;
      }
      target -= d;
    }
  };

  // Turn a run around if it goes against the flow.
  const orient = (run: Pt[]) => {
    if (!field) return run;
    const m = Math.floor(run.length / 2);
    const [a, b] = [
      run[Math.max(0, m - 1)],
      run[Math.min(run.length - 1, m + 1)],
    ];
    const [fx, fy] = field(unmap(run[m]));
    return (b[0] - a[0]) * fx * sx - (b[1] - a[1]) * fy * sy < 0
      ? [...run].reverse()
      : run;
  };

  return {
    map,
    unmap,
    /** Mark a fixed point, working out its kind from the field unless given. */
    fixed(p: Pt, kind?: Kind) {
      const s = map(p);
      if (!inFrame(s)) return;
      const k = kind ?? classify(field!, p);
      if (k === "stable" || k === "center") stable.push(s);
      else open.push(s);
      if (k === "unstable") sources.push(s);
    },
    /**
     * Follow the flow from a state, keeping points about `gap` apart in the
     * glyph. Stops near a stable point (or, going backward, an unstable one),
     * far outside the frame, after `limit` points, or when time runs out. The
     * result always runs forward in time.
     */
    trace(
      start: Pt,
      o: {
        time: number;
        h?: number;
        backward?: boolean;
        gap?: number;
        stopNear?: Pt[];
        stopRadius?: number;
        limit?: number;
      },
    ): Pt[] {
      const {
        time,
        h = 0.01,
        backward = false,
        gap = 2.4,
        stopNear = [],
        stopRadius = 1.4,
        limit = Infinity,
      } = o;
      const f: Field = backward
        ? (p) => field!(p).map((v) => -v) as Pt
        : field!;
      const targets = [...(backward ? sources : stable), ...stopNear];
      let p = start;
      const out = [map(p)];
      let last = out[0];
      let idle = 0;
      for (let t = 0; t < time; t += h) {
        p = rk4(f, p, h);
        if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) break;
        const s = map(p);
        if (Math.abs(s[0] - 100) > 170 || Math.abs(s[1] - 100) > 170) {
          out.push(s);
          break;
        }
        if (dist(s, last) >= gap) {
          out.push(s);
          last = s;
          idle = 0;
          if (out.length >= limit) break;
        } else if (++idle > 4000) break;
        if (targets.some((q) => dist(s, q) < stopRadius)) {
          out.push(s);
          break;
        }
      }
      return backward ? out.reverse() : out;
    },
    /** Add a path given in glyph coordinates. */
    add(
      pts: Pt[],
      weight: Weight,
      o: {
        closed?: boolean;
        arrows?: number;
        arrowAt?: number;
        orient?: boolean;
      } = {},
    ) {
      const {
        closed = false,
        arrows: count = 0,
        arrowAt: at = 0.5,
        orient: turn = false,
      } = o;
      if (pts.length < 2) return;
      const { runs, whole } = clip(pts, closed);
      for (let run of runs) {
        if (turn) run = orient(run);
        layers[weight].push(smooth(run, whole));
        if (count && length(run) > 26) {
          const loop = whole ? [...run, run[0]] : run;
          for (let k = 0; k < count; k++) arrowAt(loop, (at + k) / count);
        }
      }
    },
    /** A dotted line, such as a nullcline, given in state coordinates. */
    dotted(points: Pt[], step = 3.4) {
      let carry = 0;
      let prev: Pt | null = null;
      for (const p of points.map(map)) {
        if (!keep(p)) {
          prev = null;
          continue;
        }
        if (prev) {
          const d = dist(prev, p);
          let t = step - carry;
          while (t <= d) {
            dotted.push([
              prev[0] + ((p[0] - prev[0]) * t) / d,
              prev[1] + ((p[1] - prev[1]) * t) / d,
            ]);
            t += step;
          }
          carry = d - (t - step);
        } else carry = 0;
        prev = p;
      }
    },
    /** Separate dots, such as the points of a map, in glyph coordinates. */
    scatter(points: Pt[]) {
      const seen = new Set<string>();
      for (const s of points) {
        if (!keep(s)) continue;
        const key = `${Math.round(s[0] / 1.3)},${Math.round(s[1] / 1.3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        scatter.push(s);
      }
    },
    draw(detail: Detail): Drawing {
      let frameSvg = "";
      let silhouette = `<circle cx="100" cy="100" r="84" fill="#000"/>`;
      if (frame === "box") {
        frameSvg = `<path d="M${LO} ${LO}h${SIZE}v${SIZE}h-${SIZE}z" opacity=".45"/>`;
        if (detail >= 0.5) {
          const ticks: [Pt, Pt][] = [];
          for (let k = 1; k < 6; k++) {
            const t = LO + (SIZE * k) / 6;
            ticks.push(
              [
                [t, HI],
                [t, HI - 2.5],
              ],
              [
                [LO, t],
                [LO + 2.5, t],
              ],
              [
                [t, LO],
                [t, LO + 2.5],
              ],
              [
                [HI, t],
                [HI - 2.5, t],
              ],
            );
          }
          frameSvg += `<path d="${segments(ticks)}" opacity=".45"/>`;
        }
        silhouette = `<rect x="${LO}" y="${LO}" width="${SIZE}" height="${SIZE}" fill="#000"/>`;
      } else if (frame === "circle") {
        frameSvg = `<path d="${circle(100, 100, SIZE / 2)}" opacity=".45"/>`;
        silhouette = `<circle cx="100" cy="100" r="${SIZE / 2}" fill="#000"/>`;
      } else if (frame === "axes") {
        // Axes through the origin where it is in view, otherwise along the
        // left and bottom edges, with arrowheads at their positive ends.
        const o = map([
          Math.min(Math.max(0, x0), x1),
          Math.min(Math.max(0, y0), y1),
        ]);
        const axes: [Pt, Pt][] = [
          [
            [LO, o[1]],
            [HI + 4, o[1]],
          ],
          [
            [o[0], HI],
            [o[0], LO - 4],
          ],
          [
            [HI + 4, o[1]],
            [HI, o[1] - 2.2],
          ],
          [
            [HI + 4, o[1]],
            [HI, o[1] + 2.2],
          ],
          [
            [o[0], LO - 4],
            [o[0] - 2.2, LO],
          ],
          [
            [o[0], LO - 4],
            [o[0] + 2.2, LO],
          ],
        ];
        frameSvg = `<path d="${segments(axes)}" opacity=".5"/>`;
        silhouette = `<rect x="${LO}" y="${LO}" width="${SIZE}" height="${SIZE}" fill="#000"/>`;
      }
      const opens = open.map((s) => circle(s[0], s[1], OPEN)).join("");
      return {
        body:
          frameSvg +
          (dotted.length
            ? `<path class="dot" d="${dots(dotted)}" opacity=".7"/>`
            : "") +
          (layers.light.length
            ? `<path d="${layers.light.join("")}" opacity=".5"/>`
            : "") +
          (layers.main.length ? `<path d="${layers.main.join("")}"/>` : "") +
          (layers.heavy.length
            ? `<path d="${layers.heavy.join("")}" stroke-width="1.15"/>`
            : "") +
          (arrows.length ? `<path d="${segments(arrows)}"/>` : "") +
          (scatter.length
            ? `<path class="dot" d="${dots(scatter)}" opacity=".85"/>`
            : "") +
          (stable.length ? `<path class="node" d="${dots(stable)}"/>` : "") +
          (opens ? `<path d="${opens}"/>` : ""),
        silhouette,
      };
    },
  };
}

type Portrait = ReturnType<typeof portrait>;

/** Starting points spread evenly around the edge of the box, just inside it. */
function edgeStarts(box: Box, count: number, offset: number): Pt[] {
  const [x0, y0, x1, y1] = box;
  const [w, h] = [x1 - x0, y1 - y0];
  const inset = 0.015;
  return Array.from({ length: count }, (_, i) => {
    const t = ((i + offset) / count) % 1;
    const u = t * 4;
    const side = Math.floor(u);
    const f = inset + (u - side) * (1 - 2 * inset);
    if (side === 0) return [x0 + f * w, y1 - inset * h] as Pt;
    if (side === 1) return [x1 - inset * w, y1 - f * h] as Pt;
    if (side === 2) return [x1 - f * w, y0 + inset * h] as Pt;
    return [x0 + inset * w, y0 + f * h] as Pt;
  });
}

/**
 * Draw a saddle's separatrices: the paths that arrive at it, traced backward
 * and drawn heavier, and the paths that leave it, with arrows.
 */
function separatrices(
  P: Portrait,
  field: Field,
  saddle: Pt,
  scale: number,
  o: { time: number; h?: number; stopRadius?: number; limit?: number },
) {
  for (const { rate, dir } of saddleDirections(field, saddle)) {
    for (const sign of [1, -1]) {
      const start: Pt = [
        saddle[0] + sign * dir[0] * scale,
        saddle[1] + sign * dir[1] * scale,
      ];
      if (rate < 0)
        P.add(
          P.trace(start, { ...o, stopRadius: undefined, backward: true }),
          "heavy",
          { arrows: 1, arrowAt: 0.85 },
        );
      else P.add(P.trace(start, o), "main", { arrows: 1, arrowAt: 0.3 });
    }
  }
}

/** The size of a small step away from a fixed point, about one open circle across. */
const nudge = (box: Box) => ((box[2] - box[0]) * (OPEN + 2)) / SIZE;

/* ------------------------------------------------------------------ */
/* Limit cycles: every path winds onto one loop                        */
/* ------------------------------------------------------------------ */

export function phaseCycle(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  const variant = pick(
    rng,
    wide
      ? ["oscillator", "relaxation", "neuron", "resting neuron"]
      : ["oscillator", "relaxation", "neuron"],
  );

  let field: Field;
  let rest: Pt = [0, 0];
  let nullclines: Pt[][] = [];
  const sample = (from: number, to: number, f: (x: number) => Pt) =>
    Array.from({ length: 160 }, (_, i) => f(from + ((to - from) * i) / 159));

  if (variant === "oscillator") {
    // Van der Pol's oscillator: nearly a circle when mu is small, and more
    // and more lopsided as it grows.
    const mu = span([0.6, 1.8], [0.1, 3.5]);
    field = ([x, y]) => [y, mu * (1 - x * x) * y - x];
  } else if (variant === "relaxation") {
    // The same oscillator in Liénard's form, where a large mu makes it creep
    // along the cubic nullcline and then jump across.
    const mu = span([2, 4], [1, 9]);
    field = ([x, y]) => [mu * (y - (x ** 3 / 3 - x)), -x / mu];
    nullclines = [
      sample(-3, 3, (x) => [x, x ** 3 / 3 - x]),
      sample(-3, 3, (y) => [0, y]),
    ];
  } else {
    // FitzHugh and Nagumo's model of a neuron: a fast voltage and a slow
    // recovery. With enough input current it fires again and again; with
    // none it rests, and only a large enough kick sends it around once.
    const [a, b] = [0.7, 0.8];
    const eps = span([0.06, 0.1], [0.03, 0.18]);
    const current =
      variant === "neuron"
        ? span([0.45, 0.9], [0.34, 1.3])
        : span([0, 0.2], [0, 0.3]);
    field = ([v, w]) => [v - v ** 3 / 3 - w + current, eps * (v + a - b * w)];
    const v = roots((v) => v - v ** 3 / 3 + current - (v + a) / b, -3, 3)[0];
    rest = [v, (v + a) / b];
    nullclines = [
      sample(-3, 3, (v) => [v, v - v ** 3 / 3 + current]),
      sample(-3, 3, (v) => [v, (v + a) / b]),
    ];
  }

  // Find the cycle's extent by running past the transient, then frame it.
  const h = 0.01;
  let p: Pt = [rest[0] + 0.5, rest[1] + 0.3];
  for (let i = 0; i < 20000; i++) p = rk4(field, p, h);
  let [lx, ly, hx, hy] = [p[0], p[1], p[0], p[1]];
  for (let i = 0; i < 30000; i++) {
    p = rk4(field, p, h);
    [lx, ly, hx, hy] = [
      Math.min(lx, p[0]),
      Math.min(ly, p[1]),
      Math.max(hx, p[0]),
      Math.max(hy, p[1]),
    ];
  }
  const resting = hx - lx < 0.2;
  if (resting) [lx, ly, hx, hy] = [-2.1, rest[1] - 1.1, 2.1, rest[1] + 1.4];
  const [mx, my] = [(lx + hx) / 2, (ly + hy) / 2];
  const [rx, ry] = [
    ((hx - lx) / 2) * span([1.3, 1.45], [1.15, 1.8]),
    ((hy - ly) / 2) * span([1.25, 1.4], [1.1, 1.8]),
  ];
  const box: Box = [mx - rx, my - ry, mx + rx, my + ry];
  const frame: Frame = pick(
    rng,
    wide ? ["none", "box", "circle", "axes"] : ["none", "none", "box"],
  );
  const P = portrait(box, frame, field);
  P.fixed(rest);
  for (const line of nullclines) P.dotted(line);

  if (resting) {
    // Paths from the edge settle at rest; kicks past the threshold make one
    // long excursion first.
    for (const s of edgeStarts(box, scaled(detail, 5, 8), rng.next()))
      P.add(P.trace(s, { time: 200, h }), "light", { arrows: 1 });
    for (let k = 0; k < scaled(detail, 2, 4); k++) {
      const kick: Pt = [rest[0] + 0.55 + 0.35 * k, rest[1]];
      P.add(P.trace(kick, { time: 300, h }), "main", {
        arrows: 2,
        arrowAt: 0.2,
      });
    }
    return P.draw(detail);
  }

  // The cycle itself: one lap, from where the path first comes back.
  const cycle: Pt[] = [P.map(p)];
  for (let i = 0; i < 200000; i++) {
    p = rk4(field, p, h);
    const s = P.map(p);
    if (dist(s, cycle[cycle.length - 1]) >= 2.4) {
      if (cycle.length > 12 && dist(s, cycle[0]) < 2.4) break;
      cycle.push(s);
    }
  }
  P.add(cycle, "heavy", { closed: true, arrows: 2, arrowAt: rng.next() });

  const toCycle = { time: 200, h, stopNear: cycle, stopRadius: 1.6 };
  for (const s of edgeStarts(box, scaled(detail, 6, 10), rng.next()))
    P.add(P.trace(s, toCycle), "light", { arrows: 1, arrowAt: 0.35 });
  // A few paths spiral out from the unstable resting state, starting just
  // outside its open circle.
  const center = P.map(rest);
  for (let k = 0; k < scaled(detail, 2, 3); k++) {
    const a = (k / scaled(detail, 2, 3)) * TAU + rng.next();
    const s = P.unmap([
      center[0] + 5 * Math.cos(a),
      center[1] + 5 * Math.sin(a),
    ]);
    P.add(P.trace(s, toCycle), "light", { arrows: 1 });
  }
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Double well: a damped particle settling into one of two valleys     */
/* ------------------------------------------------------------------ */

export function phaseWells(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  // Duffing's equation without forcing; the tilt makes one valley deeper.
  // The wider range adds a third valley in the middle.
  const triple = wide && rng.next() < 0.4;
  const damping = span([0.15, 0.3], [0.06, 0.5]);
  const tilt = span([-0.08, 0.08], [-0.25, 0.25]);
  const inner = rng.range(0.25, 0.45);
  const force = triple
    ? (x: number) => -3 * x * (x * x - inner) * (x * x - 1) + tilt / 2
    : (x: number) => x - x ** 3 + tilt;
  // Three shallow valleys need more friction, or the paths wind round too often.
  const friction = triple ? Math.max(damping, 0.2) : damping;
  const field: Field = ([x, y]) => [y, force(x) - friction * y];
  const zoom = span([1, 1.12], [0.8, 1.5]);
  const box: Box = triple
    ? [-1.6 * zoom, -1.25 * zoom, 1.6 * zoom, 1.25 * zoom]
    : [-1.85 * zoom, -1.45 * zoom, 1.85 * zoom, 1.45 * zoom];
  const P = portrait(
    box,
    pick(rng, wide ? ["box", "circle", "axes", "none"] : ["box", "circle"]),
    field,
  );
  const points = roots(force, -2, 2).map((x) => [x, 0] as Pt);
  for (const q of points) P.fixed(q);
  // Paths stop short of the valley floors and after a couple of turns, so the
  // spirals don't fill in solid.
  for (const s of edgeStarts(box, scaled(detail, 4, 6), rng.next()))
    P.add(
      P.trace(s, { time: 80, gap: 3, stopRadius: 12, limit: 150 }),
      "light",
      { arrows: 1, arrowAt: 0.3 },
    );
  for (const q of points.filter((q) => classify(field, q) === "saddle"))
    separatrices(P, field, q, nudge(box), {
      time: span([30, 45], [15, 80]),
      stopRadius: 4,
      limit: 220,
    });
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Pendulum: swinging, going over the top, or settling                 */
/* ------------------------------------------------------------------ */

export function phasePendulum(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  const variant = pick(rng, ["frictionless", "damped"]);

  if (variant === "frictionless") {
    // With no friction, energy is conserved, so each path is a level of
    // energy: closed swings, the separatrix through the upside-down
    // positions, and rotations over the top.
    const reach = Math.PI * span([1.15, 1.5], [1, 2.4]);
    const top = span([2.2, 3], [1.5, 4.5]);
    const ymax = Math.sqrt(2 * (top + 1)) * 1.04;
    const box: Box = [-reach, -ymax, reach, ymax];
    const P = portrait(
      box,
      pick(rng, wide ? ["box", "circle", "axes", "none"] : ["box", "axes"]),
      ([x, y]) => [y, -Math.sin(x)],
    );
    const cells = Array.from({ length: 7 }, (_, i) => i - 3).filter(
      (n) => Math.abs(2 * Math.PI * n) < reach + Math.PI,
    );
    const swings = wide ? rng.int(1, 4) : scaled(detail, 2, 3);
    const overs = wide ? rng.int(1, 3) : scaled(detail, 1, 2);
    for (const n of cells) {
      const c = 2 * Math.PI * n;
      P.fixed([c, 0], "center");
      P.fixed([c + Math.PI, 0], "saddle");
      P.fixed([c - Math.PI, 0], "saddle");
      for (let k = 1; k <= swings; k++) {
        const H = -1 + (2 * k) / (swings + 1);
        const xs = Math.acos(-H);
        const oval = Array.from({ length: 72 }, (_, i) => {
          const s = (i / 72) * TAU;
          const x = xs * Math.sin(s);
          return P.map([
            c + x,
            Math.sign(Math.cos(s)) *
              Math.sqrt(Math.max(0, 2 * (H + Math.cos(x)))),
          ]);
        });
        P.add(oval, "main", { closed: true, arrows: 1, arrowAt: 0.15 });
      }
      // The separatrix: y = ±2 cos(x/2) across one cell, moving right on top.
      const arc = (sign: number) =>
        Array.from({ length: 61 }, (_, i) => {
          const x = -Math.PI + (TAU * i) / 60;
          return P.map([c + sign * x, sign * 2 * Math.cos(x / 2)]);
        });
      P.add(arc(1), "heavy", { arrows: 1 });
      P.add(arc(-1), "heavy", { arrows: 1 });
    }
    for (let k = 1; k <= overs; k++) {
      const H = 1 + ((top - 1) * k) / overs;
      for (const sign of [1, -1]) {
        const wave = Array.from({ length: 121 }, (_, i) => {
          const x = sign * (-reach + (2 * reach * i) / 120);
          return P.map([x, sign * Math.sqrt(2 * (H + Math.cos(x)))]);
        });
        P.add(wave, "main", { arrows: 1, arrowAt: 0.5 + 0.25 * sign });
      }
    }
    return P.draw(detail);
  }

  // With friction every swing dies away. The separatrices from the
  // upside-down positions spiral between the valleys and divide the states
  // by which resting place they reach. A steady torque tilts the picture.
  const friction = span([0.12, 0.28], [0.05, 0.5]);
  const torque = wide && rng.next() < 0.5 ? rng.range(0.1, 0.7) : 0;
  const field: Field = ([x, y]) => [y, -Math.sin(x) - friction * y + torque];
  const reach = Math.PI * span([1.3, 1.9], [1, 2.8]);
  const ymax = span([2.4, 3], [1.8, 4]);
  const box: Box = [-reach, -ymax, reach, ymax];
  const P = portrait(
    box,
    pick(rng, wide ? ["box", "circle", "axes"] : ["box", "axes"]),
    field,
  );
  const settle = Math.asin(torque);
  const saddles: Pt[] = [];
  for (let n = -3; n <= 3; n++) {
    P.fixed([settle + 2 * Math.PI * n, 0]);
    const s: Pt = [Math.PI - settle + 2 * Math.PI * n, 0];
    P.fixed(s);
    if (Math.abs(s[0]) < reach + 1) saddles.push(s);
  }
  for (const s of edgeStarts(box, scaled(detail, 6, 10), rng.next()))
    P.add(P.trace(s, { time: 80, stopRadius: 8 }), "light", {
      arrows: 1,
      arrowAt: 0.3,
    });
  for (const s of saddles)
    separatrices(P, field, s, nudge(box), { time: 40, stopRadius: 4 });
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Energy levels: a particle in a valley of random shape               */
/* ------------------------------------------------------------------ */

const polyFromRoots = (rs: number[]) =>
  rs.reduce<number[]>(
    (c, r) => {
      const out = new Array(c.length + 1).fill(0);
      c.forEach((a, i) => {
        out[i + 1] += a;
        out[i] -= r * a;
      });
      return out;
    },
    [1],
  );
const integrate = (c: number[]) => [0, ...c.map((a, i) => a / (i + 1))];
const evaluate = (c: number[], x: number) =>
  c.reduceRight((acc, a) => acc * x + a, 0);

export function phaseEnergy(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  // The force is a polynomial with seeded roots; each root is a resting
  // state, a center at the bottom of a valley or a saddle on a hilltop. With
  // an odd number of roots every motion stays bounded; with an even number
  // the particle can escape over the lowest hill.
  const count = pick(rng, wide ? [2, 3, 3, 4, 5] : [2, 3, 3]);
  const apart = wide ? 0.28 : 0.45;
  let rs: number[] = [];
  for (let tries = 0; tries < 60; tries++) {
    rs = Array.from({ length: count }, () => rng.range(-1, 1)).sort(
      (a, b) => a - b,
    );
    if (rs.every((r, i) => i === 0 || r - rs[i - 1] > apart)) break;
  }
  const sign = count % 2 === 0 && rng.next() < 0.5 ? -1 : 1;
  const force = polyFromRoots(rs).map((a) => a * sign);
  const V = integrate(force);
  const Vx = (x: number) => evaluate(V, x);
  const curvature = (x: number) =>
    evaluate(
      force.slice(1).map((a, i) => a * (i + 1)),
      x,
    );
  const valleys = rs.filter((r) => curvature(r) > 0);
  const hills = rs.filter((r) => curvature(r) < 0);
  const bottom = Math.min(...valleys.map(Vx));
  const passes = hills.map(Vx);
  const highest = passes.length ? Math.max(...passes) : bottom + 1;
  const bounded = count % 2 === 1;
  const top =
    highest +
    (highest - bottom) *
      (bounded ? ranges(rng, wide)([0.45, 0.7], [0.2, 1.2]) : 0.25);

  // Widen the view until the energy at each edge is above the top level,
  // so the outer paths close inside it.
  let [xl, xr] = [rs[0] - 0.2, rs[rs.length - 1] + 0.2];
  while (Vx(xl) < top * 1.0001 + 1e-9 && xl > rs[0] - 3) xl -= 0.01;
  while (Vx(xr) < top * 1.0001 + 1e-9 && xr < rs[rs.length - 1] + 3) xr += 0.01;
  if (!bounded) {
    xl = Math.max(xl, rs[0] - 0.6);
    xr = Math.min(xr, rs[rs.length - 1] + 0.6);
  }
  const [mx, wx] = [(xl + xr) / 2, ((xr - xl) / 2) * 1.08];
  const ymax = Math.sqrt(2 * (top - bottom)) * 1.1;
  const box: Box = [mx - wx, -ymax, mx + wx, ymax];
  const field: Field = ([x, y]) => [y, -evaluate(force, x)];
  const P = portrait(
    box,
    pick(
      rng,
      wide ? ["none", "box", "circle", "axes"] : ["none", "none", "axes"],
    ),
    field,
  );
  for (const r of valleys) P.fixed([r, 0], "center");
  for (const r of hills) P.fixed([r, 0], "saddle");

  const G = scaled(detail, 64, 84);
  const values = Array.from({ length: G + 1 }, (_, j) =>
    Array.from({ length: G + 1 }, (_, i) => {
      const [x, y] = [
        box[0] + ((box[2] - box[0]) * i) / G,
        box[1] + ((box[3] - box[1]) * j) / G,
      ];
      return (y * y) / 2 + Vx(x);
    }),
  );
  const toPoint = (i: number, j: number): Pt =>
    P.map([
      box[0] + ((box[2] - box[0]) * i) / G,
      box[1] + ((box[3] - box[1]) * j) / G,
    ]);
  const levels = wide ? rng.int(4, 10) : scaled(detail, 6, 9);
  const range = top - bottom;
  for (let k = 0; k < levels; k++) {
    // Space the levels closer together low in the valleys and further apart
    // near the top, where steep walls would otherwise crowd the lines.
    let L = bottom + range * ((k + 0.6) / levels) ** 1.6;
    // Keep ordinary levels away from the separatrices, which are drawn on their own.
    for (const s of passes)
      if (Math.abs(L - s) < range * 0.04)
        L = s + range * 0.04 * Math.sign(L - s || 1);
    for (const line of contourLines(values, L, toPoint))
      P.add(line.points, "main", {
        closed: line.closed,
        orient: true,
        arrows: k % 2 ? 1 : 0,
        arrowAt: 0.2,
      });
  }
  for (const s of passes)
    for (const line of contourLines(values, s + range * 1e-4, toPoint))
      P.add(line.points, "heavy", {
        closed: line.closed,
        orient: true,
        arrows: 1,
        arrowAt: 0.5,
      });
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Populations: predators and prey, or two species competing           */
/* ------------------------------------------------------------------ */

export function phaseEcology(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  const variant = pick(rng, ["predators", "competition"]);

  if (variant === "predators") {
    // Lotka and Volterra's predators and prey cycle forever around the
    // balance point, each path a level of a conserved quantity.
    const r = span([0.7, 1.4], [0.35, 2.6]);
    const field: Field = ([x, y]) => [x * (1 - y), r * y * (x - 1)];
    const H = (x: number, y: number) =>
      r * (x - Math.log(x) - 1) + (y - Math.log(y) - 1);
    const reach = span([1.3, 1.8], [0.8, 3]);
    // How far each population reaches on the outermost path.
    const far = (k: number) =>
      roots((x) => k * (x - Math.log(x) - 1) - reach, 1, 40)[0] ?? 4;
    const box: Box = [0, 0, far(r) * 1.12, far(1) * 1.12];
    const P = portrait(
      box,
      pick(rng, wide ? ["axes", "box", "none"] : ["axes"]),
      field,
    );
    P.fixed([1, 1], "center");
    const G = scaled(detail, 60, 80);
    const at = (i: number, j: number): Pt => [
      Math.max(1e-4, box[0] + ((box[2] - box[0]) * i) / G),
      Math.max(1e-4, box[1] + ((box[3] - box[1]) * j) / G),
    ];
    const values = Array.from({ length: G + 1 }, (_, j) =>
      Array.from({ length: G + 1 }, (_, i) => H(...at(i, j))),
    );
    const levels = wide ? rng.int(3, 9) : scaled(detail, 5, 7);
    for (let k = 1; k <= levels; k++) {
      const L = reach * (k / levels) ** 1.5;
      for (const line of contourLines(values, L, (i, j) => P.map(at(i, j))))
        P.add(line.points, k === levels ? "heavy" : "main", {
          closed: line.closed,
          orient: true,
          arrows: 1,
          arrowAt: 0.1,
        });
    }
    return P.draw(detail);
  }

  // Two species competing for the same resources. When each holds the other
  // back only a little they live together; when each holds the other back
  // strongly, one wins, and a separatrix divides who.
  const together = wide ? rng.next() < 0.5 : rng.next() < 0.4;
  const a = together
    ? span([0.35, 0.7], [0.15, 0.9])
    : span([1.3, 1.9], [1.1, 2.6]);
  const b = together
    ? span([0.35, 0.7], [0.15, 0.9])
    : span([1.3, 1.9], [1.1, 2.6]);
  const rho = span([0.7, 1.4], [0.3, 3]);
  const field: Field = ([x, y]) => [
    x * (1 - x - a * y),
    rho * y * (1 - y - b * x),
  ];
  const box: Box = [0, 0, 1.3, 1.3];
  const P = portrait(
    box,
    pick(rng, wide ? ["axes", "box", "none"] : ["axes"]),
    field,
  );
  const inner: Pt = [(1 - a) / (1 - a * b), (1 - b) / (1 - a * b)];
  const points: Pt[] = [[0, 0], [1, 0], [0, 1], inner];
  for (const q of points) P.fixed(q);
  const starts = [
    ...edgeStarts([0, 0, 1.3, 1.3], scaled(detail, 6, 10), rng.next()).filter(
      ([x, y]) => x > 0.1 && y > 0.1,
    ),
    ...Array.from(
      { length: scaled(detail, 2, 4) },
      (_, k) => [0.02, 0.15 + (k * 0.9) / scaled(detail, 2, 4)] as Pt,
    ),
    ...Array.from(
      { length: scaled(detail, 2, 4) },
      (_, k) => [0.15 + (k * 0.9) / scaled(detail, 2, 4), 0.02] as Pt,
    ),
  ];
  for (const s of starts)
    P.add(P.trace(s, { time: 80 }), "light", { arrows: 1, arrowAt: 0.4 });
  if (classify(field, inner) === "saddle")
    separatrices(P, field, inner, nudge(box), { time: 60 });
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Linear flows: the textbook gallery of saddles, nodes and spirals     */
/* ------------------------------------------------------------------ */

export function phaseLinear(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  const type = pick(
    rng,
    wide
      ? ["saddle", "node", "spiral", "center", "star"]
      : ["saddle", "node", "spiral"],
  );
  // Two seeded directions; the flow stretches or turns along them.
  const t1 = rng.range(0, Math.PI);
  const t2 = t1 + span([0.75, 2.4], [0.35, 2.8]);
  const Pm = [Math.cos(t1), Math.cos(t2), Math.sin(t1), Math.sin(t2)];
  const det = Pm[0] * Pm[3] - Pm[1] * Pm[2];
  const Pinv = [Pm[3] / det, -Pm[1] / det, -Pm[2] / det, Pm[0] / det];
  const flip = rng.next() < 0.5 ? -1 : 1;
  let M: number[];
  if (type === "saddle")
    M = [span([0.5, 1.2], [0.2, 2]), 0, 0, -span([0.5, 1.2], [0.2, 2])];
  else if (type === "node") {
    const slow = span([0.3, 0.6], [0.2, 0.8]) * flip;
    M = [slow, 0, 0, slow * span([2.2, 4], [1.3, 7])];
  } else if (type === "star") M = [0.6 * flip, 0, 0, 0.6 * flip];
  else {
    const grow = type === "center" ? 0 : -span([0.1, 0.25], [0.03, 0.5]) * flip;
    M = [grow, -1, 1, grow];
  }
  const mul = (A: number[], B: number[]) => [
    A[0] * B[0] + A[1] * B[2],
    A[0] * B[1] + A[1] * B[3],
    A[2] * B[0] + A[3] * B[2],
    A[2] * B[1] + A[3] * B[3],
  ];
  const A = mul(mul(Pm, M), Pinv);
  const field: Field = ([x, y]) => [A[0] * x + A[1] * y, A[2] * x + A[3] * y];
  const box: Box = [-1, -1, 1, 1];
  const frame: Frame = pick(
    rng,
    wide ? ["circle", "box", "axes", "none"] : ["circle", "circle", "box"],
  );
  const P = portrait(box, frame, field);
  P.fixed([0, 0], type === "center" ? "center" : undefined);

  const spiral = type === "spiral" || type === "center";
  const count = spiral ? scaled(detail, 4, 6) : scaled(detail, 10, 16);
  // Spirals start inside the frame, so a slowly winding one still comes into
  // view; straight flows start at the corners too, to fill a square frame.
  const radius = spiral || frame === "circle" || frame === "none" ? 0.95 : 1.38;
  const offset = rng.next();
  for (let i = 0; i < count; i++) {
    const a = ((i + offset) / count) * TAU;
    if (type === "center") {
      // Closed orbits: one lap each, at evenly spaced sizes.
      const r = (0.95 * (i + 1)) / count;
      const s: Pt = [r * Math.cos(offset * TAU), r * Math.sin(offset * TAU)];
      const lap = P.trace(s, { time: TAU * 1.02, h: 0.005 });
      P.add(lap.slice(0, -1), "main", {
        closed: true,
        arrows: 1,
        arrowAt: (i * 0.37) % 1,
      });
      continue;
    }
    const s: Pt = [radius * Math.cos(a), radius * Math.sin(a)];
    const o = { time: 30, stopRadius: spiral ? 7 : 1.4 };
    const back = P.trace(s, { ...o, backward: true });
    const ahead = P.trace(s, o);
    P.add([...back, ...ahead.slice(1)], "light", { arrows: 1, arrowAt: 0.5 });
  }
  if (type === "saddle" || type === "node") {
    // The two straight-line paths, along the directions the flow stretches.
    for (const [k, theta] of [
      [0, t1],
      [3, t2],
    ] as const) {
      for (const sign of [1, -1]) {
        const line = Array.from({ length: 30 }, (_, i) =>
          P.map([
            sign * Math.cos(theta) * i * 0.06,
            sign * Math.sin(theta) * i * 0.06,
          ]),
        );
        P.add(M[k] < 0 ? line.reverse() : line, "heavy", {
          arrows: 1,
          arrowAt: 0.6,
        });
      }
    }
  }
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Strange attractors: one long path of a chaotic system, seen at an    */
/* angle                                                               */
/* ------------------------------------------------------------------ */

type Field3 = (p: number[]) => number[];

export function phaseAttractor(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  const name = pick(
    rng,
    wide
      ? ["lorenz", "rossler", "aizawa", "halvorsen"]
      : ["lorenz", "rossler", "aizawa"],
  );
  let f: Field3;
  let h = 0.01;
  let settle = 20;
  let start = [0.1, 0, 0.1];
  let pitch = span([0.05, 0.3], [-0.6, 1.2]);
  let yaw = span([-0.4, 0.4], [0, TAU]);
  let fixed: number[][] = [];
  if (name === "lorenz") {
    const [s, b, r] = [10, 8 / 3, span([26, 30], [21, 40])];
    f = ([x, y, z]) => [s * (y - x), x * (r - z) - y, x * y - b * z];
    h = 0.004;
    const c = Math.sqrt(b * (r - 1));
    fixed = [
      [c, c, r - 1],
      [-c, -c, r - 1],
    ];
    start = [1, 1, 1];
    // x and y rise and fall nearly together, so turning the view toward
    // negative yaw spreads the two wings apart into the familiar butterfly.
    yaw = span([-0.7, -0.25], [-1.4, 0.5]);
  } else if (name === "rossler") {
    const [a, b, c] = [0.2, 0.2, span([5, 5.8], [4, 12])];
    f = ([x, y, z]) => [-y - z, x + a * y, b + z * (x - c)];
    h = 0.02;
    settle = 80;
    pitch = span([0.6, 1.1], [0, 1.5]);
  } else if (name === "aizawa") {
    const [a, b, c, d, e, g] = [0.95, 0.7, 0.6, 3.5, 0.25, 0.1];
    f = ([x, y, z]) => [
      (z - b) * x - d * y,
      d * x + (z - b) * y,
      c + a * z - z ** 3 / 3 - (x * x + y * y) * (1 + e * z) + g * z * x ** 3,
    ];
    // It is nearly symmetric around its vertical axis, so only the height of
    // the view changes the drawing: from the side a ball, from above a disc.
    pitch = span([0.15, 1.1], [-0.3, 1.5]);
  } else {
    // Above about 1.45 the flow settles onto a single repeating loop.
    const a = rng.range(1.27, 1.45);
    f = ([x, y, z]) => [
      -a * x - 4 * y - 4 * z - y * y,
      -a * y - 4 * z - 4 * x - z * z,
      -a * z - 4 * x - 4 * y - x * x,
    ];
    h = 0.005;
    start = [-1.3, 0, 0];
  }
  const step3 = (p: number[]) => {
    const add = (q: number[], k: number[], t: number) =>
      q.map((v, i) => v + k[i] * t);
    const k1 = f(p);
    const k2 = f(add(p, k1, h / 2));
    const k3 = f(add(p, k2, h / 2));
    const k4 = f(add(p, k3, h));
    return p.map(
      (v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]),
    );
  };
  // Seen from a seeded angle around the vertical axis and a seeded height.
  const project = ([x, y, z]: number[]): Pt => {
    const [u, w] = [
      x * Math.cos(yaw) - y * Math.sin(yaw),
      x * Math.sin(yaw) + y * Math.cos(yaw),
    ];
    return [u, z * Math.cos(pitch) - w * Math.sin(pitch)];
  };
  let p = start;
  for (let t = 0; t < settle; t += h) p = step3(p);
  const raw: Pt[] = [];
  const steps = Math.round(
    mix(detail, 1.5, 3) *
      20000 *
      Math.min(1, 0.004 / h) *
      (name === "lorenz" ? 1 : 2),
  );
  for (let i = 0; i < steps; i++) {
    p = step3(p);
    raw.push(project(p));
  }
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of raw)
    [x0, y0, x1, y1] = [
      Math.min(x0, x),
      Math.min(y0, y),
      Math.max(x1, x),
      Math.max(y1, y),
    ];
  const half = (Math.max(x1 - x0, y1 - y0) / 2) * 1.04;
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const box: Box = [mx - half, -my - half, mx + half, -my + half];
  const P = portrait(
    box,
    pick(rng, wide ? ["none", "none", "circle", "box"] : ["none"]),
  );
  // The state space's vertical axis points up, so flip the projection's y.
  const toGlyph = ([x, y]: Pt) => P.map([x, -y]);
  for (const q of fixed)
    P.fixed(((v) => [v[0], -v[1]] as Pt)(project(q)), "unstable");
  // Keep points about three units apart, and stop at a fixed budget, which
  // decides the drawing's weight. An attractor's shape only shows once many
  // loops overlap, so the budget is larger than for the other systems.
  const budget = scaled(detail, 800, 1800) * (name === "halvorsen" ? 1.5 : 1);
  const path: Pt[] = [toGlyph(raw[0])];
  for (const q of raw) {
    const s = toGlyph(q);
    if (dist(s, path[path.length - 1]) >= mix(detail, 3.4, 2.6)) path.push(s);
    if (path.length >= budget) break;
  }
  // Drawn light, so the line darkens where loops overlap and shows where the
  // path spends its time.
  P.add(path, "light");
  return P.draw(detail);
}

/* ------------------------------------------------------------------ */
/* Poincaré section: where orbits of a kicked rotor land, step by step */
/* ------------------------------------------------------------------ */

export function phaseSection(
  rng: Rng,
  detail: Detail,
  { wide = false }: PhaseOptions = {},
): Drawing {
  const span = ranges(rng, wide);
  // Chirikov's standard map. Below a kick strength of about one, most orbits
  // stay on smooth curves and islands; above it, chaos fills the gaps.
  const K = span([0.75, 1.05], [0.3, 1.8]);
  const box: Box = [0, 0, TAU, TAU];
  const P = portrait(
    box,
    pick(rng, wide ? ["box", "circle", "none"] : ["box"]),
  );
  const orbits = scaled(detail, 15, 26);
  const steps = scaled(detail, 70, 150);
  const shift = wide ? rng.range(0, TAU) : 0;
  const points: Pt[] = [];
  for (let k = 0; k < orbits; k++) {
    let [theta, p] =
      k % 2 === 0
        ? [Math.PI, ((k + rng.next()) / orbits) * TAU]
        : [rng.range(0, TAU), rng.range(0, TAU)];
    for (let i = 0; i < steps; i++) {
      p = (((p + K * Math.sin(theta)) % TAU) + TAU) % TAU;
      theta = (((theta + p) % TAU) + TAU) % TAU;
      // Shift the momentum by half a turn, so the main island, around the
      // rotor hanging still, sits in the middle of the frame.
      points.push(P.map([(theta + shift) % TAU, (p + Math.PI) % TAU]));
    }
  }
  P.scatter(points);
  return P.draw(detail);
}

/** Every family of phase portrait, so the seed can pick one. */
const families = [
  phaseCycle,
  phaseWells,
  phasePendulum,
  phaseEnergy,
  phaseEcology,
  phaseLinear,
  phaseAttractor,
  phaseSection,
];

export function phase(
  rng: Rng,
  detail: Detail,
  options: PhaseOptions = {},
): Drawing {
  return pick(rng, families)(rng, detail, options);
}
