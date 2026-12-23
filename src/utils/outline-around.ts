/** One upright outline around several objects on a photograph. */
import type { ObjectInView } from "./other-objects.ts";

export type Outline = ObjectInView["outline"];

// How far an outline reaches from its middle, across and down.
const reachOf = ({ rx, ry, rotation }: Outline) => {
  const turn = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [Math.hypot(rx * cos, ry * sin), Math.hypot(rx * sin, ry * cos)];
};

/** One outline as wide and as tall as several objects together. */
export function outlineAround(outlines: Outline[]): Outline {
  const across = outlines.flatMap((outline) => {
    const [reach] = reachOf(outline);
    return [outline.x - reach, outline.x + reach];
  });
  const down = outlines.flatMap((outline) => {
    const [, reach] = reachOf(outline);
    return [outline.y - reach, outline.y + reach];
  });
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [top, bottom] = [Math.min(...down), Math.max(...down)];
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    rx: (right - left) / 2,
    ry: (bottom - top) / 2,
    rotation: 0,
  };
}
