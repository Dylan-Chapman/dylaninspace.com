/** A recording's still landscape, for the preview on its page, in a shape for wide screens and one for screens held upright. */
import type { APIRoute, GetStaticPaths } from "astro";
import { landscapePicture } from "@/components/recordings/landscape/landscape-picture";
import {
  PREVIEW_SHAPES,
  type PreviewShape,
} from "@/components/recordings/landscape/still-landscape";
import { recordings } from "@/entries";
import { filesOf, loudnessOf } from "@/recording-files";

export const getStaticPaths = (async () =>
  (await recordings()).flatMap((recording) =>
    Object.keys(PREVIEW_SHAPES).map((shape) => ({
      params: { slug: recording.id, shape },
      props: { recording, shape },
    })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await landscapePicture({
    loudness: await loudnessOf(props.recording),
    seconds: filesOf(props.recording).seconds,
    shape: props.shape as PreviewShape,
    nightSky: props.recording.data["night-sky"],
  });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
