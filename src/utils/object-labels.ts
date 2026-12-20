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
  /** Where the name was and which side it tried first then. */
  was?: PreviousPlace;
  /** What this name keeps clear of when it can, though it would rather cover it than be left out. */
  avoid?: Box[];
  /** Where this name may go, best first, in place of the usual places. */
  places?: NameSide[];
}

/** Where a name's line meets the outline, and which way the name goes from there. */
export interface NamePlace {
  x: number;
  y: number;
  side: Side;
  /** When the name is above or below the outline, centers it on its line, or starts or ends it there. */
  align: Align;
}

/** Which side of its outline a name goes on, and how it lines up there. */
export type NameSide = Pick<NamePlace, "side" | "align">;

export interface PreviousPlace extends NameSide {
  belowFirst?: boolean;
}

const ALIGNS: Align[] = ["middle", "start", "end"];

// How much more room than it needs a name must have at a better place before
// it moves there, in pixels of the screen, so a name at the edge of its room
// doesn't flip back and forth from frame to frame.
const ROOM_TO_MOVE = 4;

/**
 * Places names one at a time, in the order given, so the first ones get the
 * best places. Each goes above its outline if it can, centered on its line,
 * or else starting or ending at the line; failing that, the same below, and
 * then to the right or the left. It takes the first of those where the name
 * and its line stay inside `area` and cover no name placed before it, and
 * where the name covers nothing in `keepClear`. Unless its preferred side
 * changes, a name keeps its place while it's clear and moves to a better
 * place only with a little room to spare. A name with no room is left out,
 * as undefined.
 */
export function placeNames(
  names: NameToPlace[],
  area: { width: number; height: number },
  keepClear: Box[] = [],
): (NamePlace | undefined)[] {
  const taken: Box[] = [];
  return names.map((name) => {
    const avoid = name.avoid ?? [];
    let avoiding = true;
    const isClear = (place: NameSide, room: number) => {
      const { box, space } = spot(name, place, room);
      const inside =
        space.left >= 0 &&
        space.right <= area.width &&
        space.top >= 0 &&
        space.bottom <= area.height;
      return (
        inside &&
        !taken.some((other) => overlaps(space, other)) &&
        !keepClear.some((mark) => overlaps(box, mark)) &&
        !(avoiding && avoid.some((mark) => overlaps(box, mark)))
      );
    };
    const { was, belowFirst = false } = name;
    const places = name.places ?? placesInOrder(belowFirst);
    const current =
      was && (was.belowFirst ?? false) === belowFirst
        ? places.findIndex((place) => samePlace(place, was))
        : -1;
    const choose = () => {
      const stays = current >= 0 && isClear(places[current], 0);
      return stays
        ? (places
            .slice(0, current)
            .find((better) => isClear(better, ROOM_TO_MOVE)) ?? places[current])
        : places.find((place) => isClear(place, 0));
    };
    let place = choose();
    if (!place && avoid.length) {
      avoiding = false;
      place = choose();
    }
    if (!place) return undefined;
    const { foot, space } = spot(name, place, 0);
    taken.push(space);
    return foot;
  });
}

/** Whether two names are on the same side of their outlines and line up the same way there, or are both left out. */
export const samePlace = (a?: NameSide, b?: NameSide) =>
  a === b || (!!a && !!b && a.side === b.side && a.align === b.align);

/** Where a name may go, best first. */
export function placesInOrder(belowFirst = false): NameSide[] {
  const vertical: Side[] = belowFirst ? ["below", "above"] : ["above", "below"];
  return [
    ...vertical.flatMap((side) => ALIGNS.map((align) => ({ side, align }))),
    { side: "right", align: "middle" },
    { side: "left", align: "middle" },
  ];
}

/** A name at `place` beside an outline, with where its line meets the outline. */
export function nameAt(
  {
    x,
    y,
    halfWidth,
    halfHeight,
  }: Pick<NameToPlace, "x" | "y" | "halfWidth" | "halfHeight">,
  { side, align }: NameSide,
): NamePlace {
  const foot =
    side === "left" || side === "right"
      ? { x: side === "right" ? x + halfWidth : x - halfWidth, y }
      : { x, y: side === "below" ? y + halfHeight : y - halfHeight };
  return { ...foot, side, align };
}

// Where a name's line meets its outline at a place, the box the name takes
// up there, past the end of its line, and the space the name and its line
// take up together, each grown by `room` pixels on every side.
function spot(name: NameToPlace, place: NameSide, room: number) {
  const foot = nameAt(name, place);
  const box = grow(nameBox(name, foot), room);
  const space = {
    left: Math.min(box.left, foot.x - room),
    right: Math.max(box.right, foot.x + room),
    top: Math.min(box.top, foot.y - room),
    bottom: Math.max(box.bottom, foot.y + room),
  };
  return { foot, box, space };
}

const grow = (box: Box, by: number): Box => ({
  left: box.left - by,
  right: box.right + by,
  top: box.top - by,
  bottom: box.bottom + by,
});

/** The box a name takes up at `place` beside its outline, past the end of its line. */
export const nameBoxAt = (name: NameToPlace, place: NameSide) =>
  nameBox(name, nameAt(name, place));

function nameBox({ width, height, line }: NameToPlace, foot: NamePlace): Box {
  const { side, align } = foot;
  if (side === "left" || side === "right") {
    const left = side === "right" ? foot.x + line : foot.x - line - width;
    return {
      left,
      right: left + width,
      top: foot.y - height / 2,
      bottom: foot.y + height / 2,
    };
  }
  const top = side === "below" ? foot.y + line : foot.y - line - height;
  const left =
    align === "middle"
      ? foot.x - width / 2
      : align === "start"
        ? foot.x
        : foot.x - width;
  return { left, right: left + width, top, bottom: top + height };
}
