/** A recording's still landscape, for the preview on its page, in a shape for wide screens and one for screens held upright. */
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import {
  PREVIEW_SHAPES,
  stillLandscape,
  type PreviewShape,
} from "@/components/recordings/landscape/still-landscape";
import { recordings } from "@/entries";
import { filesOf, loudnessOf } from "@/recording-files";
import { NIGHT_DARKEST, STARLIGHT } from "@/utils/site-colors";

const rgbOf = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);

export const getStaticPaths = (async () =>
  (await recordings()).flatMap((recording) =>
    Object.keys(PREVIEW_SHAPES).map((shape) => ({
      params: { slug: recording.id, shape },
      props: { recording, shape },
    })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const shape = PREVIEW_SHAPES[props.shape as PreviewShape];
  const { width, height } = shape;
  const { seconds } = filesOf(props.recording);
  const drawing = stillLandscape(
    await loudnessOf(props.recording),
    seconds,
    shape,
    rgbOf(STARLIGHT),
    props.recording.data["night-sky"] ? rgbOf(NIGHT_DARKEST) : undefined,
  );
  const image = await sharp(drawing, { raw: { width, height, channels: 4 } })
    .webp({ quality: 80 })
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
