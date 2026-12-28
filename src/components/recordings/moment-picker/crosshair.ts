/** Draws the moment picker's marks over the landscape, and two lines that cross at a point and follow its surface. */
import { heightOfFrequency } from "@/utils/frequency-scale";
import type { Moment } from "../landscape/renderer";
import type { PickedMoment } from "./picked-moments";
import type { landscapeSurface, ViewSize } from "./pointing";

const SVG = "http://www.w3.org/2000/svg";
const POINTS_PER_LINE = 240;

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

    if (pointed) {
      const { at } = pointed;
      const across = heightOfFrequency(pointed.frequency);
      line((share) => placeOf(at, share));
      line((share) => placeOf(start + (edge - start) * share, across));
      const { x, y } = placeOf(at, across);
      add("circle", { cx: x, cy: y, r: 5, class: "fill-none" });
      const lock = isLocked ? ", locked" : "";
      name(`${at.toFixed(2)} s, ${pointed.frequency} Hz${lock}`, x, y - 14);
    }
    moments.forEach(({ at, frequency }, i) => {
      if (at < start || at > edge) return;
      const { x, y } = placeOf(at, heightOfFrequency(frequency));
      add("circle", { cx: x, cy: y, r: 4, class: "fill-accent" });
      name(String(i + 1), x, y + 20);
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
