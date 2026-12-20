/** Chooses which objects the side view prints: those large enough to show, and not mostly inside a larger one's outline. */
import type { Outline } from "./turned-view";

// An outline narrower than this share of the photograph's width shows little
// more than a smudge in a print. Matched to NGC 5477 beside the Pinwheel.
const NARROWEST = 0.02;
// An object with more than this share of its outline inside a larger one's
// shows almost the same part of the photograph, as NGC 1893 does in IC 410.
const MOSTLY_INSIDE = 0.5;
// How many points across each way the share inside is counted from.
const SAMPLES = 9;

const isInside = (
  { x, y, rx, ry, rotation }: Outline,
  px: number,
  py: number,
) => {
  const turn = (rotation * Math.PI) / 180;
  const along = (px - x) * Math.cos(turn) + (py - y) * Math.sin(turn);
  const across = -(px - x) * Math.sin(turn) + (py - y) * Math.cos(turn);
  return (along / rx) ** 2 + (across / ry) ** 2 <= 1;
};

/** The share of `outline` that lies inside `other`, counted at points spread evenly across it. */
export function shareInside(outline: Outline, other: Outline) {
  const turn = (outline.rotation * Math.PI) / 180;
  let points = 0;
  let inside = 0;
  for (let i = 0; i < SAMPLES; i++) {
    for (let j = 0; j < SAMPLES; j++) {
      const along = ((2 * i + 1) / SAMPLES - 1) * outline.rx;
      const across = ((2 * j + 1) / SAMPLES - 1) * outline.ry;
      if ((along / outline.rx) ** 2 + (across / outline.ry) ** 2 > 1) continue;
      points++;
      const px = outline.x + along * Math.cos(turn) - across * Math.sin(turn);
      const py = outline.y + along * Math.sin(turn) + across * Math.cos(turn);
      if (isInside(other, px, py)) inside++;
    }
  }
  return inside / points;
}

const areaOf = ({ rx, ry }: Outline) => rx * ry;

/**
 * The objects that get a print, from those the side view cuts out of a
 * photograph `width` pixels wide. The photographed object always gets one.
 */
export function printedObjects<T extends { outline: Outline; main: boolean }>(
  objects: T[],
  width: number,
) {
  const largeEnough = ({ outline }: T) =>
    2 * Math.max(outline.rx, outline.ry) >= NARROWEST * width;
  const mostlyInsideAnother = ({ outline }: T) =>
    objects.some(
      (other) =>
        areaOf(other.outline) > areaOf(outline) &&
        shareInside(outline, other.outline) > MOSTLY_INSIDE,
    );
  return objects.filter(
    (object) =>
      object.main || (largeEnough(object) && !mostlyInsideAnother(object)),
  );
}
