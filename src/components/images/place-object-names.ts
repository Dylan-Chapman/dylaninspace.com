/** Places objects' names beside their outlines on the screen, so no name covers another. */
import type { Box } from "@/utils/boxes";
import { placeNames, type NamePlace } from "@/utils/object-labels";

// The short line from an outline to its name, in pixels of the screen, as
// long as ObjectName draws it.
const LEADER = 8;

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

// Where each name went last time, for views that keep names in place.
const lastPlaces = new WeakMap<
  HTMLElement,
  Pick<NamePlace, "side" | "align">
>();

/** Lets a name take its best place again, such as when it names something else. */
export const forgetPlace = (label: HTMLElement) => lastPlaces.delete(label);

/**
 * Places names, most wanted first, within an area of the screen, keeping
 * clear of the marks in `keepClear`, and returns where each one's line
 * meets its outline, in the same pixels. A name with no room is marked
 * `data-unplaced`, and shows above its outline only while it's pointed at
 * or chosen. With `keepPlaces`, a name stays where it was until something
 * is in its way, so names don't hop between places while the view moves.
 */
export function placeObjectNames(
  shown: ShownName[],
  area: { width: number; height: number },
  {
    keepClear = [],
    keepPlaces = false,
  }: { keepClear?: Box[]; keepPlaces?: boolean } = {},
) {
  const places = placeNames(
    shown.map(({ label, ...outline }) => ({
      ...outline,
      ...sizeOf(label),
      line: LEADER,
      was: keepPlaces ? lastPlaces.get(label) : undefined,
    })),
    area,
    keepClear,
  );
  return shown.map(({ label, x, y, halfHeight }, i) => {
    const place = places[i];
    if (place) lastPlaces.set(label, place);
    else lastPlaces.delete(label);
    label.toggleAttribute("data-unplaced", !place);
    label.dataset.side = place?.side ?? "above";
    label.dataset.align = place?.align ?? "middle";
    return place ?? { x, y: y - halfHeight };
  });
}
