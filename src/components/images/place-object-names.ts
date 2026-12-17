/** Places objects' names beside their outlines on the screen, so no name covers another. */
import type { Box } from "@/utils/boxes";
import { nameAt, placeNames, type NameSide } from "@/utils/object-labels";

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
  /**
   * Where the name went last time, which it keeps while the view moves, as
   * long as that's still clear, and when it has no room, so it moves off the
   * screen with its outline rather than jump above it.
   */
  was?: NameSide;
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
  const places = placeNames(
    shown.map(({ label, ...outline }) => ({
      ...outline,
      ...sizeOf(label),
      line: LEADER,
    })),
    area,
    keepClear,
  );
  return shown.map((name, i) => {
    const place =
      places[i] ?? nameAt(name, name.was ?? { side: "above", align: "middle" });
    name.label.toggleAttribute("data-unplaced", !places[i]);
    name.label.dataset.side = place.side;
    name.label.dataset.align = place.align;
    return place;
  });
}
