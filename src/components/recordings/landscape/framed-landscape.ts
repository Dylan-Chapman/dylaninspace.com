/** Makes the small picture of a recording's landscape for the list of recordings, with its sky behind it. */
import sharp from "sharp";
import type { SkyName } from "@/utils/recording-skies";
import { remembered } from "@/utils/remembered";
import { litLandscape, pictureKey, type Sound } from "./lit-landscape";
import { SKY_PICTURES } from "./sky-pictures";

/** In pixels, about three for each one it shows at, for sharp screens. */
export const FRAMED_SIZE = { width: 960, height: 468 };

const LANDSCAPE = { width: 960, height: 375, shownWidth: 304 };

// Matched by eye, so the stars still show at the size of the list's pictures
// and the Milky Way crosses the open sky above the ridges.
const STARRY_PIECE = { left: 1960, enlarged: 2 };

/** A piece from the top of a sky with stars, enlarged. */
function starryPiece(svg: string) {
  const { width, height } = FRAMED_SIZE;
  const { left, enlarged } = STARRY_PIECE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} 0 ${width / enlarged} ${height / enlarged}">${svg}</svg>`;
}

const skyBehind = remembered(
  async (sky: SkyName) => {
    const { draw, fit } = SKY_PICTURES[sky];
    const svg = fit === "own-size" ? starryPiece(draw()) : draw();
    return sharp(Buffer.from(svg))
      .resize({ ...FRAMED_SIZE, fit: "cover" })
      .png()
      .toBuffer();
  },
  (sky) => sky,
);

const CLEAR = {
  create: {
    ...FRAMED_SIZE,
    channels: 4 as const,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
};

/** Without a sky, the picture is see-through around the landscape. */
async function draw(sound: Sound) {
  const landscape = await litLandscape(sound, LANDSCAPE).png().toBuffer();
  const behind = sound.sky ? sharp(await skyBehind(sound.sky)) : sharp(CLEAR);
  return behind
    .composite([{ input: landscape, gravity: "south" }])
    .webp({ quality: 85, alphaQuality: 60, smartSubsample: true })
    .toBuffer();
}

// The dev server would otherwise draw every recording again on each visit.
export const framedLandscape = import.meta.env.DEV
  ? remembered(draw, pictureKey)
  : draw;
