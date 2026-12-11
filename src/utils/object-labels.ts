/** Where an object's name goes beside its outline, wherever the objects are labeled. */

/** How far an outline reaches above and below its middle, for half-extents `rx` and `ry` turned by `rotation` radians. */
export const halfHeightOf = (rx: number, ry: number, rotation: number) =>
  Math.hypot(rx * Math.sin(rotation), ry * Math.cos(rotation));

/**
 * Where a name's short line meets the outline, and which way the name goes
 * from there: above the outline, unless it's too near the top to fit, and
 * lined up on the line's middle, unless that would take it off a side, in
 * which case it starts or ends at the line instead. `room` is how much
 * space the name and its line need, in the same units as the outline.
 */
export function namePlacement(
  { x, y, halfHeight }: { x: number; y: number; halfHeight: number },
  { width }: { width: number },
  room: { across: number; up: number },
) {
  const below = y - halfHeight - room.up < 0;
  const align: "start" | "middle" | "end" =
    x - room.across / 2 < 0
      ? "start"
      : x + room.across / 2 > width
        ? "end"
        : "middle";
  return { x, y: below ? y + halfHeight : y - halfHeight, below, align };
}
