/**
 * Draw a glyph study as a complete SVG string: one form, the same way an
 * entry's glyph is drawn, or several forms combined into one glyph. Glyph
 * studies only.
 */
import { random, seedFrom } from "@/utils/random";
import { glyphSvg, type Detail, type Drawing } from "@/utils/glyphs/glyph";
import { nums } from "@/utils/glyphs/geometry";
import { forms, type Form } from "./catalog";

export interface StudyOptions {
  detail?: Detail;
  /** Draw the orbit and its moon, as an entry's glyph has. */
  orbit?: boolean;
  /** Draw from the form's wider ranges, for forms that have them. */
  wide?: boolean;
  class?: string;
}

type Draw = (
  rng: ReturnType<typeof random>,
  detail: Detail,
  options: { wide?: boolean },
) => Drawing;

function draw(
  form: Form,
  seed: string,
  detail: Detail,
  id: string,
  wide = false,
) {
  const rng = random(seedFrom(seed));
  return form === "diagram"
    ? forms.diagram(rng, detail, id)
    : (forms[form] as Draw)(rng, detail, { wide });
}

export function renderStudy(
  form: Form,
  seed: string,
  options: StudyOptions = {},
): string {
  const {
    detail = 0,
    orbit = false,
    wide = false,
    class: className = "",
  } = options;
  const id = "gs" + seedFrom(`${form}:${seed}:${detail}:${wide}`).toString(36);
  return glyphSvg(draw(form, seed, detail, id, wide), seed, {
    hideOrbit: !orbit,
    class: className,
  });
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
  options: {
    detail?: Detail;
    threads?: [number, number][];
    class?: string;
  } = {},
): string {
  const { detail = 0, threads = [], class: className = "" } = options;
  const placed = layers.map((l) => ({
    ...l,
    at: l.at ?? [100, 100],
    scale: l.scale ?? 1,
  }));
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
    ends.push(
      [a.at[0] + ux * from, a.at[1] + uy * from],
      [a.at[0] + ux * to, a.at[1] + uy * to],
    );
    for (let d = from + 3; d < to - 1; d += 3)
      dotted.push([a.at[0] + ux * d, a.at[1] + uy * d]);
  }
  const marks = (pts: [number, number][]) =>
    pts.map((p) => "M" + nums(p) + "h0").join("");
  const body =
    groups +
    (dotted.length
      ? `<path class="dot" d="${marks(dotted)}" opacity=".8"/><path class="node" d="${marks(ends)}"/>`
      : "");
  return glyphSvg({ body, silhouette: "" }, "layers", {
    hideOrbit: true,
    class: className,
  });
}
