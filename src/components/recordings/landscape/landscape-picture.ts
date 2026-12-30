/** Makes the picture of a recording's still landscape, for the preview on its page. */
import { remembered } from "@/utils/remembered";
import { litLandscape, pictureKey, type Sound } from "./lit-landscape";
import { PREVIEW_SHAPES, type PreviewShape } from "./still-landscape";

interface Picture extends Sound {
  shape: PreviewShape;
}

const draw = async ({ shape, ...sound }: Picture) =>
  litLandscape(sound, PREVIEW_SHAPES[shape]).webp({ quality: 80 }).toBuffer();

// The dev server would otherwise take many seconds to draw it on every visit.
export const landscapePicture = import.meta.env.DEV
  ? remembered(draw, pictureKey)
  : draw;
