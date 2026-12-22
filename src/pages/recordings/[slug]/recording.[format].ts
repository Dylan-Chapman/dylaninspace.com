/** A recording's audio file, served as it is. */
import fs from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";
import { recordings } from "@/entries";
import { filesOf } from "@/recording-files";

const TYPES = { mp3: "audio/mpeg", m4a: "audio/mp4" };

export const getStaticPaths = (async () =>
  (await recordings()).map((recording) => {
    const { audio, format } = filesOf(recording);
    return {
      params: { slug: recording.id, format },
      props: { audio, type: TYPES[format] },
    };
  })) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(fs.readFileSync(props.audio as string), {
    headers: { "Content-Type": props.type as string },
  });
