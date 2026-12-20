/** Makes the images the build writes beside a side view's page: each object cut out of the photograph, and the stars' light. */
import sharp from "sharp";
import { cutOut } from "./cut-out";
import { AREA, seenFrom, sideDrawingData, starsOnAxis } from "./side-data";
import type { SideViewData } from "./side-view";
import { starGlow } from "./star-glow";
import { USUAL_TURN } from "./turned-view";

/** The name of the image of the stars' light. */
export const STARS_IMAGE = "stars";

/**
 * The names of a side view's images: each object's number, in the order
 * the drawing lists them, then the stars' light, if it has stars.
 */
export function sideImageNames(side: SideViewData) {
  const layers = side.layers();
  return [
    ...sideDrawingData(layers, side).objects.map((_, i) => String(i)),
    ...(layers.photographedStars ? [STARS_IMAGE] : []),
  ];
}

/** The side view's image called `name`, as a WebP. */
export function sideImage(side: SideViewData, name: string) {
  return name === STARS_IMAGE ? starsImage(side) : objectImage(side, name);
}

// Each object is cut out as an image of its own, with its soft edge in its
// transparency rather than drawn through an SVG mask, which Firefox snaps to
// whole pixels on its own as the drawing turns, so the clouds jitter. Each is
// as sharp as it needs to be when the drawing is 3,840 pixels across, a wide
// screen with twice the pixels, and nearest straight on, where it's widest.
const SHARPEST = 3840 / AREA.width;

function objectImage(side: SideViewData, name: string) {
  const data = sideDrawingData(side.layers(), side);
  const { at, outline } = data.objects[Number(name)];
  return cutOut(side.file, outline, {
    width: side.width,
    height: side.height,
    pixelsPerPixel: seenFrom(data, 0).sizeOn(at) * SHARPEST,
  });
}

// The stars are one image of their light, drawn at four times the drawing's
// size, so they stay sharp when it fills a wide screen with twice the pixels.
// It's lossy, at a quality where the stars look the same. Each star looks as
// it does in the photograph shown as wide as the drawing: drawn at its
// layer's scale instead, most would shrink below a pixel and fade out. The
// page shows it only when it can't draw the stars itself.
const GLOW_SCALE = 4;

function starsImage(side: SideViewData) {
  const layers = side.layers();
  const { point } = seenFrom(
    sideDrawingData(layers, side),
    side.turn ?? USUAL_TURN,
  );
  const width = AREA.width * GLOW_SCALE;
  const height = AREA.height * GLOW_SCALE;
  const stars = starsOnAxis(layers).map(({ x, y, at, magnitude, color }) => {
    const [cx, cy] = point(x, y, at);
    return { x: cx * GLOW_SCALE, y: cy * GLOW_SCALE, magnitude, color };
  });
  const light = starGlow(
    stars,
    {
      photographed: layers.photographedStars!,
      pixelsPerPixel: width / side.width,
    },
    width,
    height,
  );
  return sharp(light, { raw: { width, height, channels: 3 } })
    .webp({ quality: 90, smartSubsample: true })
    .toBuffer();
}
