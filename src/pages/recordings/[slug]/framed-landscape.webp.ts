/** A recording's landscape with its sky behind it, small, for the list of recordings. */
import type { APIRoute, GetStaticPaths } from "astro";
import { framedLandscape } from "@/components/recordings/landscape/framed-landscape";
import { recordings } from "@/entries";
import { filesOf, loudnessOf } from "@/recording-files";

export const getStaticPaths = (async () =>
  (await recordings()).map((recording) => ({
    params: { slug: recording.id },
    props: { recording },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await framedLandscape({
    loudness: await loudnessOf(props.recording),
    seconds: filesOf(props.recording).seconds,
    sky: props.recording.data.sky,
  });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
