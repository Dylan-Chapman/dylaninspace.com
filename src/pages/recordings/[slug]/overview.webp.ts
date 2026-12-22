/** A small copy of a recording's spectrogram, for the drawing of the whole recording under the close view. */
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { recordings } from "@/entries";
import { filesOf } from "@/recording-files";

export const getStaticPaths = (async () =>
  (await recordings()).map((recording) => ({
    params: { slug: recording.id },
    props: { file: filesOf(recording).spectrogram },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const small = await sharp(props.file as string)
    .resize({ width: 1600, height: 96, fit: "fill" })
    .webp({ alphaQuality: 60 })
    .toBuffer();
  return new Response(new Uint8Array(small), {
    headers: { "Content-Type": "image/webp" },
  });
};
