/**
 * Forms still being considered for entry glyphs. Glyph studies only.
 */
import {
  type Detail,
  type Drawing,
  type Rng,
  TAU,
  scaled,
} from "@/utils/glyphs/drawing";
import type { Pt } from "@/utils/glyphs/geometry";
import {
  circle,
  dots,
  nums,
  polyline,
  ringPoints,
  rotate,
  segments,
} from "@/utils/glyphs/geometry";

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
  const pole = [
    Math.sin(roll) * Math.cos(lean),
    -Math.cos(roll) * Math.cos(lean),
    Math.sin(lean),
  ];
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
    return `<ellipse cx="${nums([cx])}" cy="${nums([cy])}" rx="${nums([r])}" ry="${nums(
      [r * Math.abs(n[2])],
    )}" transform="rotate(${nums([rot, cx, cy])})"/>`;
  };
  const meridians = scaled(detail, 4, 6);
  let sphere = "";
  for (let j = 0; j < meridians; j++) {
    const l = (j / meridians) * Math.PI;
    const n = [0, 1, 2].map((k) => Math.cos(l) * e1[k] + Math.sin(l) * e2[k]);
    sphere += ellipse(A[0], A[1], R, n);
  }
  for (const lat of [-0.9, -0.45, 0, 0.45, 0.9].slice(
    detail >= 0.5 ? 0 : 1,
    detail >= 0.5 ? 5 : 4,
  )) {
    const c = [
      A[0] + pole[0] * R * Math.sin(lat),
      A[1] + pole[1] * R * Math.sin(lat),
    ];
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
    Array.from(
      { length: Math.floor((x1 - x0) / step) + 1 },
      (_, i) => [x0 + i * step, 100] as Pt,
    );
  const dotted = [
    ...along(A[0] - R - 6, A[0] - R - 2, 3),
    ...along(B[0] + R2 + 3, end[0] - 3, 3),
  ];
  const nodes: Pt[] = [A, B, end];
  if (rng.next() < 0.6) nodes.push([B[0] + R2, 100]);
  const outer = rng.next() < 0.5;
  const outerDots = outer
    ? ringPoints(
        B[0],
        B[1],
        R2 + tail * 0.55,
        Math.round((R2 + tail * 0.55) * 1.6),
        0,
      )
    : [];

  const angle = rng.range(-0.45, 0.45) + (rng.next() < 0.25 ? Math.PI / 2 : 0);
  const deg = (angle * 180) / Math.PI;
  // Turn the figure, then scale it so it fills the box and center it.
  const reach = Math.max(R, R2, outer ? R2 + tail * 0.55 : 0);
  const box = {
    x0: A[0] - R - 9,
    x1: outer ? Math.max(end[0], B[0] + reach) : end[0],
    y0: 100 - reach,
    y1: 100 + reach,
  };
  const [cx, cy] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const corners = [
    [box.x0, box.y0],
    [box.x1, box.y0],
    [box.x0, box.y1],
    [box.x1, box.y1],
  ].map(([x, y]) => rotate([x, y], angle, [cx, cy]));
  const extent = Math.max(
    Math.max(...corners.map((p) => p[0])) -
      Math.min(...corners.map((p) => p[0])),
    Math.max(...corners.map((p) => p[1])) -
      Math.min(...corners.map((p) => p[1])),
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
      .map(
        (p, i) =>
          `<circle cx="${nums([p[0]])}" cy="100" r="${i === 2 ? 2.4 : 1.6}" fill="currentColor" stroke="none"/>`,
      )
      .join("") +
    `</g>`;
  const silhouette =
    `<g transform="${place}" fill="#000">` +
    `<circle cx="${nums([A[0]])}" cy="100" r="${nums([R + 3])}"/>` +
    `<circle cx="${nums([B[0]])}" cy="100" r="${nums([R2 + 3])}"/></g>`;
  return { body, silhouette };
}

/* ------------------------------------------------------------------ */
/* Orrery: planets on eccentric orbits around a star, some with moons. */
/* ------------------------------------------------------------------ */

export function orrery(rng: Rng, detail: Detail): Drawing {
  const count = rng.int(3, scaled(detail, 5, 6));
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
    const pos = (t: number): Pt =>
      rotate([cx + a * Math.cos(t), cy + b * Math.sin(t)], wr, [cx, cy]);
    if (i === dottedOrbit) {
      const n = Math.round(a * 0.9);
      for (let k = 0; k < n; k++) dotted.push(pos((k / n) * TAU));
    } else {
      ellipses += `<ellipse cx="${nums([cx])}" cy="${nums([cy])}" rx="${nums([a])}" ry="${nums([b])}" transform="rotate(${nums([w, cx, cy])})"/>`;
    }
    const planet = pos(rng.range(0, TAU));
    planets.push(planet);
    if (rng.next() < 0.35 && i > 0)
      moons.push(circle(planet[0], planet[1], rng.range(4, 7)));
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
    bows.push(
      `M${nums([100 - R * 0.86, 100 + f * R * 0.6])}A${nums([R * 1.2, ry, 0, 0, f > 0 ? 0 : 1, 100 + R * 0.86, 100 + f * R * 0.6])}`,
    );
  }
  const stars: Pt[] = [];
  const count = scaled(detail, 60, 90);
  // A loose band of stars, like a stretch of the Milky Way, plus scattered ones.
  const band = rng.range(0, Math.PI);
  while (stars.length < count) {
    const p: Pt = [rng.range(-1, 1) * R, rng.range(-1, 1) * R];
    const along = Math.abs(-Math.sin(band) * p[0] + Math.cos(band) * p[1]) / R;
    if (Math.hypot(p[0], p[1]) < R - 4 && rng.next() > along * 1.4)
      stars.push([100 + p[0], 100 + p[1]]);
  }
  const bright = stars.slice(0, rng.int(5, 8));
  const middle = stars.slice(8, 26);
  const faint = stars.slice(26);
  // Join the bright stars in the order a nearest-neighbor walk visits them.
  const order = [bright[0]];
  const left = bright.slice(1);
  while (left.length) {
    const last = order[order.length - 1];
    left.sort(
      (p, q) =>
        Math.hypot(p[0] - last[0], p[1] - last[1]) -
        Math.hypot(q[0] - last[0], q[1] - last[1]),
    );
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
