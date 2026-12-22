/**
 * The images an image's side view loads once it's opened: each object cut
 * out of the photograph.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import {
  sideImage,
  sideImageNames,
} from "@/components/images/side-view/side-images";
import { images } from "@/entries";
import { sideViewOf } from "@/astronomy";

export const getStaticPaths = (async () => {
  const all = await images();
  return all.flatMap((image) => {
    const side = sideViewOf(image);
    return side
      ? sideImageNames(side).map((name) => ({
          params: { slug: image.id, name },
          props: { side },
        }))
      : [];
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props, params }) =>
  new Response(new Uint8Array(await sideImage(props.side, params.name!)), {
    headers: { "Content-Type": "image/webp" },
  });
