/** Finds the other objects the entry lists by where they are on the stage, as stars are found. */
import type { ObjectInView } from "@/utils/other-objects";
import { ringAround, smallestAt, type Outline } from "../shared/outline";
import type { Projection, Spot } from "./projection";

export type ObjectFinder = ReturnType<typeof objectFinder>;

export function objectFinder({
  objects,
  projection,
  stage,
  shown,
  offersPlace = () => false,
}: {
  objects: ObjectInView[];
  projection: Projection;
  stage: { clientWidth: number; clientHeight: number };
  /** Where the view shows the reader now. */
  shown: Spot;
  /** Whether the reader can choose a place outlined by hand, which shows only with what's worth finding. */
  offersPlace?: (object: number) => boolean;
}) {
  const canChoose = (object: number) =>
    !objects[object].place || offersPlace(object);

  /**
   * An object's ring on the stage, in pixels from its middle, seen from a
   * spot with `aim` in the middle of the view, which is also where it can be
   * pointed at. Objects lie on the photograph, so they grow and move with it.
   */
  function outlineOf(object: number, aim: number[], along: number): Outline {
    const outline = objects[object].outline;
    const perPhotoPixel = 1 / projection.photoPixelsPerPixel(along);
    const [planeX, planeY] = projection.onPlane(outline.x, outline.y);
    const scale = perPhotoPixel / (projection.pixel * projection.nebula);
    return ringAround(
      outline,
      { x: (planeX - aim[0]) * scale, y: (planeY - aim[1]) * scale },
      perPhotoPixel,
    );
  }

  const shownOutline = (object: number) =>
    outlineOf(object, projection.camera(shown).aim, shown.along);

  return {
    count: objects.length,
    outlineOf,

    /**
     * The object whose outline holds a point of the stage, in pixels from
     * its middle, or comes within `reach` pixels of it, or -1. Where outlines
     * overlap, the smallest is found, as it would be hard to point at
     * otherwise. One too large on the stage to point inside is chosen by its name.
     */
    at(point: number[], reach: number) {
      return smallestAt(
        objects.map((_, object) =>
          canChoose(object) ? shownOutline(object) : undefined,
        ),
        point,
        reach,
        stage,
      );
    },

    canChoose,

    /** Whether an object can be chosen and its middle is on the stage. */
    onStage(object: number) {
      if (!canChoose(object)) return false;
      const { x, y } = shownOutline(object);
      return (
        Math.abs(x) < stage.clientWidth / 2 &&
        Math.abs(y) < stage.clientHeight / 2
      );
    },

    /** The object listed under a name, or -1. */
    named(simbad: string) {
      return objects.findIndex((object) => object.simbad === simbad);
    },
  };
}
