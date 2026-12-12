/** Where objects' names go beside their outlines, wherever the objects are labeled. */
import { overlaps, type Box } from "./boxes";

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
 * takes the first of those that stays inside `area` and covers no name
 * placed before it. A name with no such place is left out, as undefined.
 */
export function placeNames(
  names: NameToPlace[],
  area: { width: number; height: number },
): (NamePlace | undefined)[] {
  const taken: Box[] = [];
  return names.map(({ x, y, halfHeight, width, height, belowFirst }) => {
    for (const below of belowFirst ? [true, false] : [false, true])
      for (const align of ALIGNS) {
        const foot = below ? y + halfHeight : y - halfHeight;
        const left =
          align === "middle"
            ? x - width / 2
            : align === "start"
              ? x
              : x - width;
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
