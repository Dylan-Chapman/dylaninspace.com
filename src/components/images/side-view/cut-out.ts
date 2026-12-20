/** Cuts each object the side view draws out of the photograph, with a soft edge, as an image of its own. */
import sharp from "sharp";
import { halfHeightOf, halfWidthOf } from "@/utils/object-labels";

interface Outline {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** In degrees, clockwise. */
  rotation: number;
}

// Cut-outs reach a little past each catalog outline and fade there, so the
// faint edges of a galaxy aren't cut off sharply. The fade starts this share
// of the way out.
const REACH = 1.3;
const FADE_FROM = 0.6;

/**
 * How much of the photograph shows at the point `x`, `y` of a cut-out
 * around `outline`, from 1 inside to 0 past its soft edge.
 */
export function shownAt(
  { x, y, rx, ry, rotation }: Outline,
  px: number,
  py: number,
) {
  const turn = (rotation * Math.PI) / 180;
  const dx = px - x;
  const dy = py - y;
  const along = dx * Math.cos(turn) + dy * Math.sin(turn);
  const across = -dx * Math.sin(turn) + dy * Math.cos(turn);
  const out = Math.hypot(along / (rx * REACH), across / (ry * REACH));
  return Math.min(Math.max((1 - out) / (1 - FADE_FROM), 0), 1);
}

/**
 * The rectangle a cut-out around `outline` covers, in whole pixels of a
 * photograph `width` by `height`, trimmed at its edges.
 */
export function cutOutBox(outline: Outline, width: number, height: number) {
  const turn = (outline.rotation * Math.PI) / 180;
  const across = halfWidthOf(outline.rx * REACH, outline.ry * REACH, turn);
  const down = halfHeightOf(outline.rx * REACH, outline.ry * REACH, turn);
  const left = Math.max(Math.floor(outline.x - across), 0);
  const top = Math.max(Math.floor(outline.y - down), 0);
  const right = Math.min(Math.ceil(outline.x + across), width);
  const bottom = Math.min(Math.ceil(outline.y + down), height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * A WebP of the photograph in `file` cut out around `outline`, with its
 * soft edge in its transparency, and where it goes on the photograph. The
 * outline is counted in pixels of a photograph `width` by `height`, which
 * the file may be larger or smaller than. The cut-out is at most
 * `pixelsPerPixel` times the box's size, and never larger than the file.
 */
export async function cutOut(
  file: string,
  outline: Outline,
  {
    width,
    height,
    pixelsPerPixel,
  }: { width: number; height: number; pixelsPerPixel: number },
) {
  const box = cutOutBox(outline, width, height);
  const photograph = sharp(file);
  const { width: fileWidth = width } = await photograph.metadata();
  const fileScale = fileWidth / width;
  const scale = Math.min(fileScale, pixelsPerPixel);
  const outWidth = Math.max(Math.round(box.width * scale), 1);
  const outHeight = Math.max(Math.round(box.height * scale), 1);
  const colors = await photograph
    .extract({
      left: Math.round(box.x * fileScale),
      top: Math.round(box.y * fileScale),
      width: Math.max(Math.round(box.width * fileScale), 1),
      height: Math.max(Math.round(box.height * fileScale), 1),
    })
    .resize(outWidth, outHeight, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const pixels = Buffer.alloc(outWidth * outHeight * 4);
  for (let row = 0; row < outHeight; row++) {
    for (let column = 0; column < outWidth; column++) {
      const at = row * outWidth + column;
      colors.copy(pixels, at * 4, at * 3, at * 3 + 3);
      pixels[at * 4 + 3] = Math.round(
        255 *
          shownAt(
            outline,
            box.x + ((column + 0.5) * box.width) / outWidth,
            box.y + ((row + 0.5) * box.height) / outHeight,
          ),
      );
    }
  }
  const image = await sharp(pixels, {
    raw: { width: outWidth, height: outHeight, channels: 4 },
  })
    .webp({ quality: 90, alphaQuality: 90 })
    .toBuffer();
  return { ...box, href: `data:image/webp;base64,${image.toString("base64")}` };
}
