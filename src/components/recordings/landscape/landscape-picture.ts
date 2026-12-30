/** Makes the picture of a recording's still landscape, for the preview on its page. */
import { createHash } from "node:crypto";
import sharp from "sharp";
import { remembered } from "@/utils/remembered";
import { lightUnder } from "./light";
import type { Loudness } from "./loudness";
import type { SkyName } from "@/utils/recording-skies";
import {
  PREVIEW_SHAPES,
  stillLandscape,
  type PreviewShape,
} from "./still-landscape";

interface Picture {
  loudness: Loudness;
  seconds: number;
  shape: PreviewShape;
  /** The sky behind it, which lights it and doesn't show through its dark parts. */
  sky?: SkyName;
}

function draw({ loudness, seconds, shape, sky }: Picture) {
  const { width, height } = PREVIEW_SHAPES[shape];
  const drawing = stillLandscape(
    loudness,
    seconds,
    PREVIEW_SHAPES[shape],
    lightUnder(sky),
    sky !== undefined,
  );
  return sharp(drawing, { raw: { width, height, channels: 4 } })
    .webp({ quality: 80 })
    .toBuffer();
}

/** Tells apart pictures of different recordings, or of one drawn another way. */
export const pictureKey = <P extends { loudness: Loudness }>({
  loudness,
  ...rest
}: P) =>
  JSON.stringify([
    createHash("sha256").update(loudness.values).digest("hex"),
    loudness.columns,
    rest,
  ]);

// The dev server would otherwise take many seconds to draw it on every visit.
export const landscapePicture = import.meta.env.DEV
  ? remembered(async (picture: Picture) => draw(picture), pictureKey)
  : draw;
