/** Draws the moment picker's marks over the landscape, and two lines that cross at a point and follow its surface. */
import { heightOfFrequency } from "@/utils/frequency-scale";
import type { Moment } from "../landscape/renderer";
import type { PickedMoment } from "./picked-moments";
import type { landscapeSurface, ViewSize } from "./pointing";

const SVG = "http://www.w3.org/2000/svg";
const POINTS_PER_LINE = 240;
// The tallest a sound can stand is 1.
const POLE_HEIGHT = 1.1;

/** Returns how to draw them. Each mark has its place in `moments` as `data-mark`. */
export function crosshairIn(
  svg: SVGSVGElement,
  surface: ReturnType<typeof landscapeSurface>,
) {
  return function draw(
    landscape: Moment,
    view: ViewSize,
    moments: PickedMoment[],
    pointed?: Pick<PickedMoment, "at" | "frequency">,
    isLocked = false,
  ) {
    svg.replaceChildren();
    const { edge, span } = landscape;
    const start = Math.max(0, edge - span);
    const placeOf = (time: number, frequency: number) =>
      surface.placeOf({ time, frequency }, landscape, view);
    const line = (pointAt: (share: number) => { x: number; y: number }) => {
      const points = Array.from({ length: POINTS_PER_LINE + 1 }, (_, i) => {
        const { x, y } = pointAt(i / POINTS_PER_LINE);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      add("polyline", { points: points.join(" "), class: "fill-none" });
    };

    /** Stands on the surface and rises over every peak, with its name on top. */
    const pole = (
      time: number,
      frequency: number,
      words: string,
      color: string,
    ) => {
      const foot = placeOf(time, frequency);
      const point = { time, frequency };
      const top = surface.placeOf(point, landscape, view, POLE_HEIGHT);
      const ends = { x1: foot.x, y1: foot.y, x2: top.x, y2: top.y };
      add("line", { ...ends, class: "stroke-night-950 [stroke-width:5]" });
      add("line", { ...ends, class: `${color} [stroke-width:2]` });
      name(words, top.x, top.y - 8);
    };

    if (pointed) {
      const { at } = pointed;
      const across = heightOfFrequency(pointed.frequency);
      line((share) => placeOf(at, share));
      line((share) => placeOf(start + (edge - start) * share, across));
      const lock = isLocked ? ", locked" : "";
      const words = `${at.toFixed(2)} s, ${pointed.frequency} Hz${lock}`;
      pole(at, across, words, "stroke-ink");
    }
    moments.forEach((moment, i) => {
      const { at, frequency } = moment;
      if (at < start || at > edge) return;
      const across = heightOfFrequency(frequency);
      // The crosshair's own pole stands here while the mark is dragged.
      if (moment !== pointed) pole(at, across, String(i + 1), "stroke-accent");
      const { x, y } = placeOf(at, across);
      add("circle", { cx: x, cy: y, r: 4, class: "fill-accent stroke-none" });
      // Easier to grab than the dot itself.
      add("circle", {
        cx: x,
        cy: y,
        r: 11,
        class: "pointer-events-auto cursor-move fill-transparent stroke-none",
        "data-mark": i,
      });
    });
  };

  function add(kind: string, attributes: Record<string, string | number>) {
    const element = document.createElementNS(SVG, kind);
    for (const [name, value] of Object.entries(attributes))
      element.setAttribute(name, String(value));
    svg.append(element);
    return element;
  }
  function name(text: string, x: number, y: number) {
    add("text", {
      x,
      y,
      "text-anchor": "middle",
      class:
        "fill-ink stroke-night-950 font-mono text-xs [paint-order:stroke] [stroke-width:4]",
    }).textContent = text;
  }
}
