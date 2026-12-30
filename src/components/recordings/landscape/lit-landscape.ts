/** Draws a recording's still landscape in the light of its sky, for every picture made of it. */
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { SkyName } from "@/utils/recording-skies";
import { lightUnder } from "./light";
import type { Loudness } from "./loudness";
import { stillLandscape, type Shape } from "./still-landscape";

export interface Sound {
  loudness: Loudness;
  seconds: number;
  /** The sky behind it, which lights it and doesn't show through its dark parts. */
  sky?: SkyName;
}

export function litLandscape({ loudness, seconds, sky }: Sound, shape: Shape) {
  const drawing = stillLandscape(
    loudness,
    seconds,
    shape,
    lightUnder(sky),
    sky !== undefined,
  );
  const { width, height } = shape;
  return sharp(drawing, { raw: { width, height, channels: 4 } });
}

/** Tells apart pictures of different recordings, and of one drawn another way, such as in another shape. */
export const pictureKey = <Picture extends Sound>({
  loudness,
  ...rest
}: Picture) =>
  JSON.stringify([
    createHash("sha256").update(loudness.values).digest("hex"),
    loudness.columns,
    rest,
  ]);
