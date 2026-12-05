/**
 * Draw a glyph study as a complete SVG string, optionally with an orbit that
 * passes behind the drawing on one side and in front of it on the other.
 * Glyph studies only: a prototype for choosing a direction.
 */
import { random, seedFrom } from "@/utils/random";
import type { Detail, Drawing } from "./forms";
import { forms, type Form } from "./catalog";
import { nums } from "./geometry";

export type Orbit = "none" | "flat" | "around";

export interface StudyOptions {
  detail?: Detail;
  /**
   * none: no orbit. flat: the whole ellipse drawn over the glyph, as the
   * production glyph does now. around: the back half hidden behind the glyph
   * and the glyph's lines broken where the front half crosses them.
   */
  orbit?: Orbit;
  /** Draw from the form's wider ranges, for forms that have them. */
  wide?: boolean;
  class?: string;
}

type Draw = (rng: ReturnType<typeof random>, detail: Detail, options: { wide?: boolean }) => Drawing;

function draw(form: Form, seed: string, detail: Detail, id: string, wide = false) {
  const rng = random(seedFrom(seed));
  return form === "diagram" ? forms.diagram(rng, detail, id) : (forms[form] as Draw)(rng, detail, { wide });
}

const open = (className: string) =>
  `<svg viewBox="-10 -10 220 220" class="glyph-study ${className}" fill="none" stroke="currentColor" ` +
  `stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;

export function renderStudy(form: Form, seed: string, options: StudyOptions = {}): string {
  const { detail = "small", orbit = "none", wide = false, class: className = "" } = options;
  const id = "gs" + seedFrom(`${form}:${seed}:${detail}:${orbit}:${wide}`).toString(36);
  const drawing = draw(form, seed, detail, id, wide);

  let defs = "";
  let orbitBack = "";
  let orbitFront = "";
  let bodyMask = "";
  if (orbit !== "none") {
    // The orbit has its own random numbers, so turning it on or off never
    // changes the drawing.
    const o = random(seedFrom(seed + ":orbit"));
    const tilt = o.range(-28, 28);
    const rx = o.range(90, 98);
    const ry = o.range(20, 32);
    const t = (tilt * Math.PI) / 180;
    const point = (a: number) => [
      100 + rx * Math.cos(a) * Math.cos(t) - ry * Math.sin(a) * Math.sin(t),
      100 + rx * Math.cos(a) * Math.sin(t) + ry * Math.sin(a) * Math.cos(t),
    ];
    const [right, left] = [point(0), point(Math.PI)];
    const arc = (from: number[], to: number[], sweep: number) =>
      `M${nums(from)}A${nums([rx, ry, tilt, 0, sweep, ...to])}`;
    // Seen from a little above, the lower half of the ring is the near side.
    const front = arc(right, left, 1);
    const back = arc(left, right, 1);
    const moon = point(o.range(0.2, 0.8) * Math.PI);
    const region = `maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240"`;

    if (orbit === "around") {
      defs =
        `<mask id="${id}-behind" ${region}><rect x="-20" y="-20" width="240" height="240" fill="#fff"/>${drawing.silhouette}</mask>` +
        `<mask id="${id}-cross" ${region}><rect x="-20" y="-20" width="240" height="240" fill="#fff"/>` +
        `<path d="${front}" stroke="#000" stroke-width="6" fill="none"/></mask>`;
      orbitBack = `<path d="${back}" mask="url(#${id}-behind)" opacity=".8"/>`;
      bodyMask = ` mask="url(#${id}-cross)"`;
    } else {
      orbitBack = `<path d="${back}" opacity=".8"/>`;
    }
    orbitFront =
      `<path d="${front}" opacity=".9"/>` +
      `<circle cx="${nums([moon[0]])}" cy="${nums([moon[1]])}" r="2.6" fill="var(--accent)" stroke="none"/>`;
  }

  return (
    open(className) +
    (defs ? `<defs>${defs}</defs>` : "") +
    orbitBack +
    `<g${bodyMask}>${drawing.body}</g>` +
    orbitFront +
    `</svg>`
  );
}

/** One drawing placed inside a combined glyph. */
export interface Layer {
  form: Form;
  seed: string;
  /** Where its center goes, in the 200-unit box. */
  at?: [number, number];
  scale?: number;
  opacity?: number;
}

/**
 * Several drawings in one glyph: nested, overlaid, or set around a main one.
 * Each pair in `threads` is joined by a dotted line from rim to rim, with a
 * node at each end, to show that the two drawings belong together.
 */
export function renderLayers(
  layers: Layer[],
  options: { detail?: Detail; threads?: [number, number][]; class?: string } = {},
): string {
  const { detail = "small", threads = [], class: className = "" } = options;
  const placed = layers.map((l) => ({ ...l, at: l.at ?? [100, 100], scale: l.scale ?? 1 }));
  const groups = placed
    .map((l, i) => {
      const id = "gl" + seedFrom(`${l.form}:${l.seed}:${i}`).toString(36);
      const { body } = draw(l.form, l.seed, detail, id);
      const move = `translate(${nums(l.at)}) scale(${l.scale.toFixed(3)}) translate(-100 -100)`;
      return `<g transform="${move}"${l.opacity ? ` opacity="${l.opacity}"` : ""}>${body}</g>`;
    })
    .join("");
  const ends: [number, number][] = [];
  const dotted: [number, number][] = [];
  for (const [i, j] of threads) {
    const [a, b] = [placed[i], placed[j]];
    const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
    const len = Math.hypot(dx, dy);
    const [ux, uy] = [dx / len, dy / len];
    const from = 92 * a.scale + 3;
    const to = len - 92 * b.scale - 3;
    ends.push([a.at[0] + ux * from, a.at[1] + uy * from], [a.at[0] + ux * to, a.at[1] + uy * to]);
    for (let d = from + 3; d < to - 1; d += 3) dotted.push([a.at[0] + ux * d, a.at[1] + uy * d]);
  }
  const marks = (pts: [number, number][]) => pts.map((p) => "M" + nums(p) + "h0").join("");
  return (
    open(className) +
    groups +
    (dotted.length ? `<path class="dot" d="${marks(dotted)}" opacity=".8"/><path class="node" d="${marks(ends)}"/>` : "") +
    `</svg>`
  );
}
