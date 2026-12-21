/**
 * An image's stars, for its 3D view: the stars.bin that `npm run stars`
 * saved in the entry's folder, served as it is. Only images with star data
 * get one.
 */
import fs from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";
import { images, starFileOf, type ImageEntry } from "@/entries";
import { readStars } from "@/utils/stars";

export const getStaticPaths = (async () => {
  const all = await images();
  return all.flatMap((image) => {
    const file = starFileOf(image);
    return file ? [{ params: { slug: image.id }, props: { file, image } }] : [];
  });
}) satisfies GetStaticPaths;

// Stars are placed in the photograph file's pixels, so a copy of another
// size needs them fetched again.
export const GET: APIRoute = ({ props }) => {
  const file = props.file as string;
  const { width, height } = (props.image as ImageEntry).data.image;
  const bytes = fs.readFileSync(file);
  const { placedOn } = readStars(new Uint8Array(bytes).buffer);
  if (placedOn.width !== width || placedOn.height !== height) {
    throw new Error(
      `${file} was fetched for a ${placedOn.width}×${placedOn.height} photograph, but the entry's is ${width}×${height} now. Run npm run stars again for this image.`,
    );
  }
  return new Response(bytes, {
    headers: { "Content-Type": "application/octet-stream" },
  });
};
