/** Makes the picture of a recording's still landscape. */
import { createHash } from "node:crypto";
import sharp from "sharp";
import { remembered } from "@/utils/remembered";
import { NIGHT_DARKEST, STARLIGHT } from "@/utils/site-colors";
import type { Loudness } from "./loudness";
import {
  PREVIEW_SHAPES,
  stillLandscape,
  type PreviewShape,
} from "./still-landscape";

interface Picture {
  loudness: Loudness;
  seconds: number;
  shape: PreviewShape;
  /** Fills the landscape's dark parts, so the night sky behind it doesn't show through. */
  nightSky: boolean;
}

const rgbOf = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);

function draw({ loudness, seconds, shape, nightSky }: Picture) {
  const { width, height } = PREVIEW_SHAPES[shape];
  const drawing = stillLandscape(
    loudness,
    seconds,
    PREVIEW_SHAPES[shape],
    rgbOf(STARLIGHT),
    nightSky ? rgbOf(NIGHT_DARKEST) : undefined,
  );
  return sharp(drawing, { raw: { width, height, channels: 4 } })
    .webp({ quality: 80 })
    .toBuffer();
}

const keyOf = ({ loudness, ...rest }: Picture) =>
  JSON.stringify([
    createHash("sha256").update(loudness.values).digest("hex"),
    loudness.columns,
    rest,
  ]);

// The dev server would otherwise take many seconds to draw it on every visit.
export const landscapePicture = import.meta.env.DEV
  ? remembered(async (picture: Picture) => draw(picture), keyOf)
  : draw;
