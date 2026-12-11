/** Finds the other objects the entry lists by where they are on the stage, as stars are found. */
import type { ObjectInView } from "@/utils/other-objects";
import type { Outline } from "./outline";
import { isInside } from "./outline";
import type { Projection, Spot } from "./projection";

// An object drawn narrower than this, in pixels of the screen, is outlined
// and found as if it were this wide, so it can still be pointed at.
const NARROWEST = 8;

export type ObjectFinder = ReturnType<typeof objectFinder>;

export function objectFinder({
  objects,
  projection,
  canvas,
  shown,
}: {
  objects: ObjectInView[];
  projection: Projection;
  canvas: { clientWidth: number; clientHeight: number };
  /** Where the view shows the reader now. */
  shown: Spot;
}) {
  /**
   * An object's outline on the stage, in pixels from its middle, seen from a
   * spot with `aim` in the middle of the view. Objects lie on the
   * photograph, so they grow and move with it.
   */
  function outlineOf(object: number, aim: number[], along: number): Outline {
    const { x, y, rx, ry, rotation } = objects[object].outline;
    const perPhotoPixel = 1 / projection.photoPixelsPerPixel(along);
    const [planeX, planeY] = projection.onPlane(x, y);
    const scale = perPhotoPixel / (projection.pixel * projection.nebula);
    return {
      x: (planeX - aim[0]) * scale,
      y: (planeY - aim[1]) * scale,
      rx: Math.max(NARROWEST / 2, rx * perPhotoPixel),
      ry: Math.max(NARROWEST / 2, ry * perPhotoPixel),
      rotation: (rotation * Math.PI) / 180,
    };
  }

  const area = ({ rx, ry }: Outline) => rx * ry;
  const shownOutline = (object: number) =>
    outlineOf(object, projection.camera(shown).aim, shown.along);

  return {
    count: objects.length,
    outlineOf,

    /**
     * The object whose outline holds a point of the stage, in pixels from
     * its middle, or comes within `reach` pixels of it, or -1. Where outlines
     * overlap, the smallest is found, as it would be hard to point at otherwise.
     */
    at(point: number[], reach: number) {
      let found = -1;
      let smallest = Infinity;
      for (let object = 0; object < objects.length; object++) {
        const outline = shownOutline(object);
        if (isInside(outline, point, reach) && area(outline) < smallest)
          [found, smallest] = [object, area(outline)];
      }
      return found;
    },

    /** Whether an object's middle is on the stage. */
    onStage(object: number) {
      const { x, y } = shownOutline(object);
      return (
        Math.abs(x) < canvas.clientWidth / 2 &&
        Math.abs(y) < canvas.clientHeight / 2
      );
    },

    /** The object listed under a name, or -1. */
    named(simbad: string) {
      return objects.findIndex((object) => object.simbad === simbad);
    },
  };
}
