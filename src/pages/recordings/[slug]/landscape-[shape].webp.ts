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
import { STARLIGHT } from "@/utils/site-colors";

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
  const light = stillLandscape(
    await loudnessOf(props.recording),
    seconds,
    shape,
    props.recording.data.moments.length > 0,
  );
  const drawing = await sharp({
    create: { width, height, channels: 3, background: STARLIGHT },
  })
    .joinChannel(Buffer.from(light), { raw: { width, height, channels: 1 } })
    // The color is the same everywhere. Fewer steps of opacity would show as
    // bands where the lines are close together.
    .webp({ quality: 1, alphaQuality: 100 })
    .toBuffer();
  return new Response(new Uint8Array(drawing), {
    headers: { "Content-Type": "image/webp" },
  });
};
