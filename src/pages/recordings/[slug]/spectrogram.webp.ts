/** A recording's spectrogram: the drawing `npm run spectrogram` saved in the entry's folder. */
import fs from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";
import { recordings } from "@/entries";
import { filesOf } from "@/recording-files";

export const getStaticPaths = (async () =>
  (await recordings()).map((recording) => ({
    params: { slug: recording.id },
    props: { file: filesOf(recording).spectrogram },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(fs.readFileSync(props.file as string), {
    headers: { "Content-Type": "image/webp" },
  });
