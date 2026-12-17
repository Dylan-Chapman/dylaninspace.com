/** Placing the names of objects and stars over the viewer's photograph, and over the page's, so none covers another. */
import { halfHeightOf, ringRadius } from "@/utils/object-labels";
import type { ObjectInView } from "@/utils/other-objects";
import { placeObjectNames, type ShownName } from "../place-object-names";

/** A name on the photograph, by where its ring is: its middle in pixels of the photograph, and how far it reaches above and below that in pixels of the screen. */
export type PlacedName = ShownName & { size: number };

export const outlineName = (
  label: HTMLElement,
  { x, y, rx, ry, rotation }: ObjectInView["outline"],
  scale: number,
  belowFirst = false,
): PlacedName => ({
  label,
  x,
  y,
  halfHeight: halfHeightOf(
    ringRadius(rx * scale),
    ringRadius(ry * scale),
    (rotation * Math.PI) / 180,
  ),
  size: rx * ry,
  belowFirst,
});

/**
 * Places names over a photograph `photo` pixels in size, shown `scale`
 * times that size, so none covers another. The `first` ones get the best
 * places, and then the largest objects do.
 */
export function placeNamesOnPhoto(
  first: PlacedName[],
  rest: PlacedName[],
  photo: { width: number; height: number },
  scale: number,
) {
  const shown = [...first, ...rest.toSorted((a, b) => b.size - a.size)];
  const { width, height } = photo;
  const places = placeObjectNames(
    shown.map((name) => ({ ...name, x: name.x * scale, y: name.y * scale })),
    { width: width * scale, height: height * scale },
  );
  places.forEach(({ x, y }, i) => {
    const { style } = shown[i].label;
    style.left = `${(x / scale / width) * 100}%`;
    style.top = `${(y / scale / height) * 100}%`;
  });
}

/**
 * Places the names of the labels over a photograph `photo` pixels in size,
 * shown `scale` times that size, so none covers another, trying below first
 * for the objects `isNameBelow` picks.
 */
export function placeLabels(
  labels: HTMLElement,
  objects: ObjectInView[],
  photo: { width: number; height: number },
  scale: number,
  isNameBelow: (simbad: string) => boolean,
) {
  const names = labels.querySelectorAll<HTMLElement>("[data-object-label]");
  placeNamesOnPhoto(
    [],
    objects.map(({ outline, simbad }, object) =>
      outlineName(names[object], outline, scale, isNameBelow(simbad)),
    ),
    photo,
    scale,
  );
}
