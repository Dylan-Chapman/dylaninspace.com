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

type Align = "start" | "middle" | "end";

export interface NameToPlace {
  /** The outline's middle, and how far it reaches above and below it. */
  x: number;
  y: number;
  halfHeight: number;
  /** The space the name and its short line take up. */
  width: number;
  height: number;
  /** Tries below the outline before above it, such as to keep clear of a line running up from it. */
  belowFirst?: boolean;
  /** Where the name went last time, which it keeps while that's still clear. */
  was?: Pick<NamePlace, "below" | "align">;
}

/** Where a name's line meets the outline, and which way the name goes from there. */
export interface NamePlace {
  x: number;
  y: number;
  below: boolean;
  /** Centers the name on its line, or starts or ends it there. */
  align: Align;
}

const ALIGNS: Align[] = ["middle", "start", "end"];

/**
 * Places names one at a time, in the order given, so the first ones get the
 * best places. Each goes above its outline if it can, centered on its line,
 * or else starting or ending at the line; failing that, the same below. It
 * takes the first of those that stays inside `area` and covers neither a
 * name placed before it nor anything in `keepClear`, though a name that
 * says where it was tries there before anywhere else. A name with no such
 * place is left out, as undefined.
 */
export function placeNames(
  names: NameToPlace[],
  area: { width: number; height: number },
  keepClear: Box[] = [],
): (NamePlace | undefined)[] {
  const taken = [...keepClear];
  return names.map(({ x, y, halfHeight, width, height, belowFirst, was }) => {
    const sides = belowFirst ? [true, false] : [false, true];
    const places = sides.flatMap((below) =>
      ALIGNS.map((align) => ({ below, align })),
    );
    for (const { below, align } of was ? [was, ...places] : places) {
      const foot = below ? y + halfHeight : y - halfHeight;
      const left =
        align === "middle" ? x - width / 2 : align === "start" ? x : x - width;
      const box = {
        left,
        right: left + width,
        top: below ? foot : foot - height,
        bottom: below ? foot + height : foot,
      };
      const inside =
        box.left >= 0 &&
        box.right <= area.width &&
        box.top >= 0 &&
        box.bottom <= area.height;
      if (!inside || taken.some((other) => overlaps(box, other))) continue;
      taken.push(box);
      return { x, y: foot, below, align };
    }
    return undefined;
  });
}
