/** Makes the images the build writes beside a side view's page: each object cut out of the photograph. */
import { cutOut } from "./cut-out";
import { AREA, seenFrom, sideDrawingData } from "./side-data";
import type { SideViewData } from "./side-view";

/** The names of a side view's images: each object's number, in the order the drawing lists them. */
export const sideImageNames = (side: SideViewData) =>
  side.layers().objects.map((_, i) => String(i));

// Each object is cut out as an image of its own, with its soft edge in its
// transparency rather than drawn through an SVG mask, which Firefox snaps to
// whole pixels on its own as the drawing turns, so the clouds jitter. Each is
// as sharp as it needs to be when the drawing is 3,840 pixels across, a wide
// screen with twice the pixels, and nearest straight on, where it's widest.
const SHARPEST = 3840 / AREA.width;

/** The side view's image called `name`, one object cut out, as a WebP. */
export function sideImage(side: SideViewData, name: string) {
  const data = sideDrawingData(side.layers(), side);
  const { at, outline } = data.objects[Number(name)];
  return cutOut(side.file, outline, {
    width: side.width,
    height: side.height,
    pixelsPerPixel: seenFrom(data, 0).sizeOn(at) * SHARPEST,
  });
}
