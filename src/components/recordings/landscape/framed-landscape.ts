/** Makes the small picture of a recording's landscape for the list of recordings, with its sky behind it. */
import sharp from "sharp";
import type { SkyName } from "@/utils/recording-skies";
import { remembered } from "@/utils/remembered";
import { pictureKey } from "./landscape-picture";
import { lightUnder } from "./light";
import type { Loudness } from "./loudness";
import { SKY_PICTURES } from "./sky-pictures";
import { stillLandscape } from "./still-landscape";

/** In pixels, about three for each one it shows at, for sharp screens. */
export const FRAMED_SIZE = { width: 960, height: 468 };

const LANDSCAPE = { width: 960, height: 375, shownWidth: 304 };

interface Picture {
  loudness: Loudness;
  seconds: number;
  /** Without one, the picture is see-through around the landscape. */
  sky?: SkyName;
}

const skyBehind = remembered(
  async (sky: SkyName) => {
    const { draw, fit, size } = SKY_PICTURES[sky];
    const whole = sharp(Buffer.from(draw()));
    const cut =
      fit === "own-size"
        ? whole.extract({
            left: Math.round((size.width - FRAMED_SIZE.width) / 2),
            top: 0,
            ...FRAMED_SIZE,
          })
        : whole.resize({ ...FRAMED_SIZE, fit: "cover" });
    return cut.png().toBuffer();
  },
  (sky) => sky,
);

async function draw({ loudness, seconds, sky }: Picture) {
  const { width, height } = LANDSCAPE;
  const drawing = stillLandscape(
    loudness,
    seconds,
    LANDSCAPE,
    lightUnder(sky),
    sky !== undefined,
  );
  const behind = sky
    ? sharp(await skyBehind(sky))
    : sharp({
        create: {
          ...FRAMED_SIZE,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      });
  return behind
    .composite([
      {
        input: Buffer.from(drawing),
        raw: { width, height, channels: 4 },
        gravity: "south",
      },
    ])
    .webp({ quality: 85, smartSubsample: true })
    .toBuffer();
}

// The dev server would otherwise draw every recording again on each visit.
export const framedLandscape = import.meta.env.DEV
  ? remembered(draw, pictureKey)
  : draw;
