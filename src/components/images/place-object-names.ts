/** Places objects' names beside their outlines on the screen, so no name covers another. */
import type { Box } from "@/utils/boxes";
import { placeNames } from "@/utils/object-labels";

// The short line from an outline up to its name, in pixels of the screen,
// as long as ObjectName draws it.
const LEADER = 8;

export interface ShownName {
  /** The name's ObjectName. */
  label: HTMLElement;
  /** The outline's middle and how far it reaches above and below it, in pixels of the screen. */
  x: number;
  y: number;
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
      height: name.offsetHeight + LEADER,
    };
    if (size.width) sizes.set(label, size);
  }
  return { width: size.width, height: size.height };
}

/**
 * Places names, most wanted first, within an area of the screen, keeping
 * clear of the marks in `keepClear`, and returns where each one's line
 * meets its outline, in the same pixels. A name with no room is marked
 * `data-unplaced`, and shows above its outline only while it's pointed at
 * or chosen.
 */
export function placeObjectNames(
  shown: ShownName[],
  area: { width: number; height: number },
  keepClear: Box[] = [],
) {
  const places = placeNames(
    shown.map(({ label, ...outline }) => ({ ...outline, ...sizeOf(label) })),
    area,
    keepClear,
  );
  return shown.map(({ label, x, y, halfHeight }, i) => {
    const place = places[i];
    label.toggleAttribute("data-unplaced", !place);
    label.toggleAttribute("data-below", place?.below ?? false);
    label.dataset.align = place?.align ?? "middle";
    return place ?? { x, y: y - halfHeight };
  });
}
