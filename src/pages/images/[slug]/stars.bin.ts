/**
 * An image's stars, for its 3D view: the stars.bin that `npm run stars`
 * saved in the entry's folder, served as it is. Only images with star data
 * get one.
 */
import fs from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";
import { images } from "@/entries";
import { starFileOf } from "@/astronomy";

export const getStaticPaths = (async () => {
  const all = await images();
  return all.flatMap((image) => {
    const file = starFileOf(image);
    return file ? [{ params: { slug: image.id }, props: { file } }] : [];
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(fs.readFileSync(props.file as string), {
    headers: { "Content-Type": "application/octet-stream" },
  });
