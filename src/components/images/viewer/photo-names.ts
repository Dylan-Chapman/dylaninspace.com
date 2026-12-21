/** Placing the names of objects and stars over the viewer's photograph, and over the page's, so none covers another. */
import { halfHeightOf, halfWidthOf, ringRadius } from "@/utils/object-labels";
import type { ObjectInView } from "@/utils/other-objects";
import { placeObjectNames, type ShownName } from "../shared/place-object-names";

/** A name on the photograph, by where its ring is: its middle in pixels of the photograph, and how far it reaches each way from that in pixels of the screen. */
export type PlacedName = ShownName & { size: number };

export function outlineName(
  label: HTMLElement,
  { x, y, rx, ry, rotation }: ObjectInView["outline"],
  scale: number,
  belowFirst = false,
): PlacedName {
  const ring = [
    ringRadius(rx * scale),
    ringRadius(ry * scale),
    (rotation * Math.PI) / 180,
  ] as const;
  return {
    label,
    x,
    y,
    halfWidth: halfWidthOf(...ring),
    halfHeight: halfHeightOf(...ring),
    size: rx * ry,
    belowFirst,
  };
}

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
