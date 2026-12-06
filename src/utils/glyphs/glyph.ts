/**
 * Draw an entry's glyph as a complete SVG: one of the forms, drawn from a
 * seed, usually with an orbit and its moon around it. The orbit's back half
 * passes behind the drawing and its front half crosses over it, breaking the
 * drawing's lines where it does. Runs at build time and, in the glyph
 * explorer, in the browser.
 */
import { random, seedFrom } from "@/utils/random";
import type { Detail, Drawing } from "./drawing";
import {
  cells,
  chords,
  flow,
  harmonograph,
  phyllotaxis,
  ribbon,
  rings,
} from "./forms";
import {
  phase,
  phaseAttractor,
  phaseCycle,
  phaseEcology,
  phaseEnergy,
  phaseLinear,
  phasePendulum,
  phaseSection,
  phaseWells,
} from "./phase-portraits";
import { nums } from "./geometry";

export type { Detail, Drawing } from "./drawing";

export const forms = {
  rings,
  ribbon,
  chords,
  cells,
  harmonograph,
  phyllotaxis,
  flow,
  phase,
  "phase-cycle": phaseCycle,
  "phase-wells": phaseWells,
  "phase-pendulum": phasePendulum,
  "phase-energy": phaseEnergy,
  "phase-ecology": phaseEcology,
  "phase-linear": phaseLinear,
  "phase-attractor": phaseAttractor,
  "phase-section": phaseSection,
};
export type Form = keyof typeof forms;

/** The form of every glyph that isn't given one. */
export const defaultForm: Form = "rings";

/**
 * An entry's glyph as the entry gives it: the seed, usually its slug, and the
 * form and settings chosen for it in the glyph explorer, if any.
 */
export interface GlyphChoice {
  seed: string;
  form?: Form;
  /** Draw from the form's wider ranges, as chosen in the glyph explorer. */
  wide?: boolean;
  "hide-orbit"?: boolean;
}

export interface DrawOptions {
  /**
   * The width in pixels the glyph is shown at, or the widest it gets if that
   * changes with the screen. Its lines are the same width at any size, so a
   * smaller glyph draws fewer of them to keep from becoming a smudge. This
   * doesn't set the glyph's width on the page; CSS does.
   */
  size: number;
  /** Draw from the form's wider ranges, for forms that have them. */
  wide?: boolean;
}

// The widths each form's settings are chosen for: a glyph in an archive row
// and the large one on the home page.
const SMALL = 112;
const LARGE = 384;

/**
 * The detail a form draws at for a glyph shown `size` pixels wide: 0 at the
 * small width and 1 at the large one. Each doubling of the width adds the
 * same amount of detail, and widths outside that range work too, such as a
 * 16-pixel favicon.
 */
const detailFor = (size: number): Detail =>
  Math.log(size / SMALL) / Math.log(LARGE / SMALL);

type DrawForm = (
  rng: ReturnType<typeof random>,
  detail: Detail,
  options: { wide?: boolean },
) => Drawing;

/** Draw one form from a seed, without the orbit. */
export function drawForm(
  form: Form,
  seed: string,
  { size, wide = false }: DrawOptions,
): Drawing {
  return (forms[form] as DrawForm)(random(seedFrom(seed)), detailFor(size), {
    wide,
  });
}

export interface SvgOptions {
  /** Leave out the orbit and its moon. */
  hideOrbit?: boolean;
  class?: string;
  /** Names the glyph for screen readers. Without one, the glyph is hidden from them. */
  title?: string;
}

/**
 * Wrap a drawing in its SVG, with the orbit drawn from the same seed. The
 * orbit has its own random numbers, so hiding it never changes the drawing.
 */
export function glyphSvg(
  drawing: Drawing,
  seed: string,
  { hideOrbit = false, class: className = "", title }: SvgOptions = {},
): string {
  // Names the masks below after what they draw. The same glyph drawn twice on
  // a page gets the same names, which is harmless because its masks are the
  // same too.
  const id = "glyph-" + seedFrom(seed + drawing.body).toString(36);
  const label = title
    ? `role="img"><title>${escape(title)}</title>`
    : `aria-hidden="true">`;
  const open =
    `<svg viewBox="-10 -10 220 220" class="glyph ${className}" fill="none" stroke="currentColor" ` +
    `stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" ${label}`;
  if (hideOrbit) return open + drawing.body + `</svg>`;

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
  const arc = (from: number[], to: number[]) =>
    `M${nums(from)}A${nums([rx, ry, tilt, 0, 1, ...to])}`;
  // Seen from a little above, the lower half of the ring is the near side.
  const front = arc(right, left);
  const back = arc(left, right);
  const moon = point(o.range(0.2, 0.8) * Math.PI);
  const region = `maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240"`;
  const all = `<rect x="-20" y="-20" width="240" height="240" fill="#fff"/>`;

  return (
    open +
    `<defs>` +
    // The back of the orbit is hidden wherever the drawing covers it.
    `<mask id="${id}-behind" ${region}>${all}${drawing.silhouette}</mask>` +
    // The drawing is cut away along the front of the orbit, so the orbit reads as passing in front.
    `<mask id="${id}-cross" ${region}>${all}<path d="${front}" stroke="#000" stroke-width="6" fill="none"/></mask>` +
    `</defs>` +
    `<path d="${back}" mask="url(#${id}-behind)" opacity=".8"/>` +
    `<g mask="url(#${id}-cross)">${drawing.body}</g>` +
    `<path d="${front}" opacity=".9"/>` +
    `<circle cx="${nums([moon[0]])}" cy="${nums([moon[1]])}" r="2.6" fill="var(--accent)" stroke="none"/>` +
    `</svg>`
  );
}

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
