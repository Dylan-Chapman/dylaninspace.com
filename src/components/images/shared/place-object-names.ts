/** Places objects' names beside their outlines on the screen, so no name covers another, or a small ring when there's room. */
import type { Box } from "@/utils/boxes";
import { nameAt, placeNames, type PreviousPlace } from "@/utils/object-labels";

// The short line from an outline to its name, in pixels of the screen, as
// long as ObjectName draws it.
const LEADER = 8;
// A ring that reaches no farther than this from its middle, in pixels of the
// screen, is small enough for a name to hide most of it.
const SMALL_RING = 30;

export interface ShownName {
  /** The name's ObjectName. */
  label: HTMLElement;
  /** The outline's middle and how far it reaches each way from it, in pixels of the screen. */
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  belowFirst?: boolean;
}

// Where each name is now, which it keeps while that's clear, and also when it
// has no room, so it moves off the screen with its outline rather than jump
// above it.
const places = new WeakMap<HTMLElement, PreviousPlace>();

/** Forgets where a name was, so it goes to its best place next time, such as when it names something else. */
export const forgetPlace = (label: HTMLElement) => places.delete(label);

// A name is measured again only when its text changes, such as the chosen
// star's tag, rather than on every frame of the 3D view.
const sizes = new WeakMap<
  HTMLElement,
  { text: string; width: number; height: number }
>();
function sizeOf(label: HTMLElement) {
  const name = label.querySelector<HTMLElement>("[data-object-name]")!;
  const text = name.textContent ?? "";
  let size = sizes.get(label);
  if (size?.text !== text) {
    size = {
      text,
      width: name.offsetWidth,
      height: name.offsetHeight,
    };
    if (size.width) sizes.set(label, size);
  }
  return { width: size.width, height: size.height };
}

const boxAround = ({ x, y, halfWidth, halfHeight }: ShownName): Box => ({
  left: x - halfWidth,
  right: x + halfWidth,
  top: y - halfHeight,
  bottom: y + halfHeight,
});

/**
 * Places names, most wanted first, within an area of the screen, keeping
 * clear of the marks in `keepClear`, and returns where each one's line
 * meets its outline, in the same pixels, with its place. A name with no room
 * is marked `data-unplaced`, and shows where it was, or else above its
 * outline, only while it's pointed at or chosen.
 */
export function placeObjectNames(
  shown: ShownName[],
  area: { width: number; height: number },
  keepClear: Box[] = [],
) {
  const smallRings = shown.flatMap((name) =>
    Math.max(name.halfWidth, name.halfHeight) > SMALL_RING
      ? []
      : [{ name, box: boxAround(name) }],
  );
  const placed = placeNames(
    shown.map(({ label, ...outline }) => ({
      ...outline,
      avoid: smallRings
        .filter(({ name }) => name.label !== label)
        .map(({ box }) => box),
      ...sizeOf(label),
      line: LEADER,
      was: places.get(label),
    })),
    area,
    keepClear,
  );
  return shown.map((name, i) => {
    const { label } = name;
    const place =
      placed[i] ??
      nameAt(name, places.get(label) ?? { side: "above", align: "middle" });
    if (placed[i]) {
      const { side, align } = place;
      places.set(label, { side, align, belowFirst: name.belowFirst });
    }
    label.toggleAttribute("data-unplaced", !placed[i]);
    label.dataset.side = place.side;
    label.dataset.align = place.align;
    return place;
  });
}
