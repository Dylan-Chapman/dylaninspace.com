/**
 * The forms an entry's glyph can take, each drawn from a seed. A form's code
 * decides every glyph drawn with it, including ones chosen by hand, so change
 * it only on purpose and look over the glyph explorer before committing.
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
import type { Pt } from "./geometry";
import {
  circle,
  dots,
  fit,
  nums,
  ringPoints,
  rotate,
  segments,
  smooth,
} from "./geometry";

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
  const raw = Array.from({ length: samples }, (_, i) =>
    center((i / samples) * TAU),
  );
  const width = rng.range(15, 20);
  // Leave room around the loop for the band's half-width.
  const [line] = fit([raw], 172 - 2 * width);

  // The band turns over m times around the loop; where cos(m·t + φ) passes
  // zero, every strand meets at the center line and the band looks twisted.
  const turns = rng.int(2, 3);
  const phase = rng.range(0, TAU);
  const swell = { k: rng.int(1, 2), p: rng.range(0, TAU) };
  const strands = scaled(detail, 11, 18);
  const curl = rng.range(1.25, 1.57); // how far around the tube the strip reaches
  const step = scaled(detail, 6, 5); // the smooth curve needs only some of the points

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
    const area = Math.abs(
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    );
    const sides =
      Math.hypot(b[0] - a[0], b[1] - a[1]) *
      Math.hypot(c[0] - b[0], c[1] - b[1]) *
      Math.hypot(c[0] - a[0], c[1] - a[1]);
    return area ? sides / (2 * area) : Infinity;
  });
  const limit = radius.map((_, i) => {
    let m = Infinity;
    for (let j = -18; j <= 18; j++)
      m = Math.min(
        m,
        radius[(i + j + samples) % samples] * (1 + Math.abs(j) / 12),
      );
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
      pts.push([
        line[i][0] + normals[i][0] * w,
        line[i][1] + normals[i][1] * w,
      ]);
    }
    paths.push(smooth(pts, true));
  }

  const spine = smooth(
    line.filter((_, i) => i % step === 0),
    true,
  );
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
  const n = scaled(detail, 84, 120);
  const lower = rng.range(0.75, 1.1); // the second hoop's size against the first
  const height = rng.range(0.8, 1.3);
  // Twisting the hoops apart by close to half a turn pinches the threads
  // into a narrow waist; less leaves a wide one.
  const twist = rng.range(0.55, 0.92) * Math.PI;
  const wobble = {
    k: rng.int(2, 3),
    a: rng.range(0, 0.12),
    p: rng.range(0, TAU),
  };
  const hoop = (t: number, r: number, z: number, sign: number): number[] => {
    const rr = r * (1 + sign * wobble.a * Math.sin(wobble.k * t + wobble.p));
    return [rr * Math.cos(t), rr * Math.sin(t), z];
  };

  // Seen from a little above, then turned on the page.
  const tip = rng.range(0.25, 0.65);
  const turn = (rng.next() < 0.5 ? Math.PI / 2 : 0) + rng.range(-0.35, 0.35);
  const view = ([x, y, z]: number[]): Pt => [
    x,
    -(y * Math.sin(tip) + z * Math.cos(tip)),
  ];

  const threads: [Pt, Pt][] = [];
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const a = view(hoop(t, 1, height / 2, 1));
    const b = view(hoop(t + twist, lower, -height / 2, -1));
    threads.push([a, b]);
    if (i % 2 === 0) {
      top.push(a);
      bottom.push(b);
    }
  }
  const flat = threads.flat();
  const [ends, topFit, bottomFit] = fit([flat, top, bottom], 172).map((g) =>
    g.map((p) => rotate(p, turn)),
  );
  const pairs = threads.map(
    (_, i) => [ends[2 * i], ends[2 * i + 1]] as [Pt, Pt],
  );
  const hoops = smooth(topFit, true) + smooth(bottomFit, true);

  return {
    body: `<path d="${segments(pairs)}" opacity=".55"/><path d="${hoops}" opacity=".9"/>`,
    silhouette: `<path d="${hoops}" fill="#000" stroke="#000" stroke-width="6"/>`,
  };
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
        const c: Pt = [
          from.c[0] + Math.cos(dir) * d,
          from.c[1] + Math.sin(dir) * d,
        ];
        const clear = placed.every(
          (p) => Math.hypot(p.c[0] - c[0], p.c[1] - c[1]) > p.r + r + 12,
        );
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
  const cellsAt = placed.map((p, i) => ({
    c: fitted[1][i],
    r: p.r * k,
    style: p.style,
  }));

  let lines = "";
  let faint = "";
  const dotPts: Pt[] = [];
  const nodes: Pt[] = [];

  for (const { c, r, style } of cellsAt) {
    const [x, y] = c;
    const spokes = Math.round(r / mix(detail, 3, 2.2)) + 4;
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
      (best, o, j) =>
        j < i && Math.hypot(o.c[0] - p.c[0], o.c[1] - p.c[1]) < best.d
          ? { o, d: Math.hypot(o.c[0] - p.c[0], o.c[1] - p.c[1]) }
          : best,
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
  const count = scaled(detail, 12, 20);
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
      for (const h of harmonics)
        r +=
          h.amp *
          Math.sin(h.k * a + h.phase + h.drift * t * Math.PI + twist * t);
      return [
        100 + offset.x * (1 - t) + base * r * Math.cos(a),
        100 + offset.y * (1 - t) + base * r * Math.sin(a),
      ] as Pt;
    });
  };
  const all = Array.from({ length: count }, (_, i) => ring(i / (count - 1)));
  const body = all
    .map(
      (pts, i) =>
        `<path d="${smooth(pts, true)}" opacity="${nums([0.45 + (0.55 * i) / count])}"/>`,
    )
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
    {
      f: fx + rng.range(-0.015, 0.015),
      a: rng.range(0.25, 0.6),
      p: rng.range(0, TAU),
    },
    { f: fy, a: 1, p: rng.range(0, TAU) },
    {
      f: fy + rng.range(-0.015, 0.015),
      a: rng.range(0.25, 0.6),
      p: rng.range(0, TAU),
    },
  ];
  const cycles = scaled(detail, 24, 36);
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
      e *
        (terms[0].a * Math.sin(terms[0].f * t + terms[0].p) +
          terms[1].a * Math.sin(terms[1].f * t + terms[1].p)),
      e *
        (terms[2].a * Math.sin(terms[2].f * t + terms[2].p) +
          terms[3].a * Math.sin(terms[3].f * t + terms[3].p)),
    ]);
  }
  const [line] = fit([pts], 172);
  return {
    body: `<path d="${smooth(line)}" opacity=".75"/>`,
    silhouette: `<circle cx="100" cy="100" r="70" fill="#000"/>`,
  };
}

/* ------------------------------------------------------------------ */
/* Phyllotaxis: seeds packed at a fixed turn, as in a sunflower head,  */
/* and joined along one family of spirals.                          */
/* ------------------------------------------------------------------ */

export function phyllotaxis(rng: Rng, detail: Detail): Drawing {
  // The golden angle packs seeds most evenly; nearby angles show spokes or
  // tighter spirals instead.
  const angle =
    (pick(rng, [137.508, 137.508, 99.502, 151.135]) + rng.range(-0.25, 0.25)) *
    (Math.PI / 180);
  const n = scaled(detail, rng.int(180, 260), 340);
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const r = 86 * Math.sqrt((i + 0.5) / n);
    return [100 + r * Math.cos(i * angle), 100 + r * Math.sin(i * angle)];
  });
  const sizes = [
    pts.slice(0, n / 3),
    pts.slice(n / 3, (2 * n) / 3),
    pts.slice((2 * n) / 3),
  ];
  // Join each seed in the outer three quarters to the one a Fibonacci number
  // of places later, which traces one family of spirals.
  const step = pick(rng, [13, 21, 34]);
  const lines: [Pt, Pt][] = [];
  for (let i = Math.floor(n / 4); i + step < n; i++)
    lines.push([pts[i], pts[i + step]]);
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
      u += ((w.s * -dy + w.pull * dx) / d2) * 0.1;
      v += ((w.s * dx + w.pull * dy) / d2) * 0.1;
    }
    const len = Math.hypot(u, v) || 1;
    return [u / len, v / len];
  };

  // Lines keep apart by marking the cells of a fine grid they pass through.
  const sep = mix(detail, 0.1, 0.075);
  const cell = sep / 2;
  const owner = new Map<string, number>();
  const keyOf = ([x, y]: Pt) =>
    `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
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
    .map((l) =>
      smooth(
        l
          .filter((_, i) => i % 4 === 0 || i === l.length - 1)
          .map(([x, y]) => [100 + x * 90, 100 + y * 90] as Pt),
      ),
    )
    .join("");
  return {
    body: `<path d="${d}" opacity=".8"/>`,
    silhouette: `<circle cx="100" cy="100" r="86" fill="#000"/>`,
  };
}
