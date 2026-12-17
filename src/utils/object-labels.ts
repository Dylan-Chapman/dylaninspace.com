/** Where objects' names go beside their outlines, wherever the objects are labeled. */
import { overlaps, type Box } from "./boxes";

// Rings are drawn this many pixels of the screen outside an object's
// outline, so a chosen ring's dark edge, 4.5 pixels wide, lies in the sky
// around a small galaxy rather than over it.
export const RING_GAP = 4;
// The smallest outline a ring is drawn around, as a radius in pixels of the
// screen, so a galaxy only a few pixels across still gets a ring.
export const SMALLEST_RING = 4;

/** The radius a ring is drawn at, in pixels of the screen, around an outline `radius` pixels of the screen across its middle. */
export const ringRadius = (radius: number) =>
  Math.max(radius, SMALLEST_RING) + RING_GAP;

/** How far an outline reaches above and below its middle, for half-extents `rx` and `ry` turned by `rotation` radians. */
export const halfHeightOf = (rx: number, ry: number, rotation: number) =>
  Math.hypot(rx * Math.sin(rotation), ry * Math.cos(rotation));

/** How far an outline reaches left and right of its middle, for half-extents `rx` and `ry` turned by `rotation` radians. */
export const halfWidthOf = (rx: number, ry: number, rotation: number) =>
  Math.hypot(rx * Math.cos(rotation), ry * Math.sin(rotation));

export type Side = "above" | "below" | "left" | "right";
type Align = "start" | "middle" | "end";

export interface NameToPlace {
  /** The outline's middle, and how far it reaches each way from it. */
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  /** The space the name takes up, and the length of its short line. */
  width: number;
  height: number;
  line: number;
  /** Tries below the outline before above it, such as to keep clear of a line running up from it. */
  belowFirst?: boolean;
  /** Where the name went last time, which it keeps while that's still clear. */
  was?: Pick<NamePlace, "side" | "align">;
}

/** Where a name's line meets the outline, and which way the name goes from there. */
export interface NamePlace {
  x: number;
  y: number;
  side: Side;
  /** When the name is above or below the outline, centers it on its line, or starts or ends it there. */
  align: Align;
}

const ALIGNS: Align[] = ["middle", "start", "end"];

/**
 * Places names one at a time, in the order given, so the first ones get the
 * best places. Each goes above its outline if it can, centered on its line,
 * or else starting or ending at the line; failing that, the same below, and
 * then to the right or the left. It takes the first of those where the name
 * and its line stay inside `area` and cover no name placed before it, and
 * where the name covers nothing in `keepClear`, though a name that says
 * where it was tries there before anywhere else. A name with no such place
 * is left out, as undefined.
 */
export function placeNames(
  names: NameToPlace[],
  area: { width: number; height: number },
  keepClear: Box[] = [],
): (NamePlace | undefined)[] {
  const taken: Box[] = [];
  return names.map((name) => {
    const vertical: Side[] = name.belowFirst
      ? ["below", "above"]
      : ["above", "below"];
    const places = [
      ...vertical.flatMap((side) => ALIGNS.map((align) => ({ side, align }))),
      { side: "right", align: "middle" } as const,
      { side: "left", align: "middle" } as const,
    ];
    for (const place of name.was ? [name.was, ...places] : places) {
      const { foot, box } = spot(name, place);
      // The name's short line reaches back to its foot.
      const space = {
        left: Math.min(box.left, foot.x),
        right: Math.max(box.right, foot.x),
        top: Math.min(box.top, foot.y),
        bottom: Math.max(box.bottom, foot.y),
      };
      const inside =
        space.left >= 0 &&
        space.right <= area.width &&
        space.top >= 0 &&
        space.bottom <= area.height;
      if (
        !inside ||
        taken.some((other) => overlaps(space, other)) ||
        keepClear.some((mark) => overlaps(box, mark))
      )
        continue;
      taken.push(space);
      return { ...foot, ...place };
    }
    return undefined;
  });
}

// Where a name's line meets its outline at a place, and the box the name
// takes up there, past the end of its line.
function spot(
  { x, y, halfWidth, halfHeight, width, height, line }: NameToPlace,
  { side, align }: Pick<NamePlace, "side" | "align">,
) {
  if (side === "left" || side === "right") {
    const footX = side === "right" ? x + halfWidth : x - halfWidth;
    const left = side === "right" ? footX + line : footX - line - width;
    return {
      foot: { x: footX, y },
      box: {
        left,
        right: left + width,
        top: y - height / 2,
        bottom: y + height / 2,
      },
    };
  }
  const footY = side === "below" ? y + halfHeight : y - halfHeight;
  const top = side === "below" ? footY + line : footY - line - height;
  const left =
    align === "middle" ? x - width / 2 : align === "start" ? x : x - width;
  return {
    foot: { x, y: footY },
    box: { left, right: left + width, top, bottom: top + height },
  };
}
