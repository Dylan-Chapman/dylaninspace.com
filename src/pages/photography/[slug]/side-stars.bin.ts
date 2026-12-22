/**
 * The stars an image's side view draws once they're shown, placed
 * along its axis. Only images with a side view and star data get one.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { sideStarsFile } from "@/components/images/side-view/side-stars-file";
import { starsOnAxis } from "@/components/images/side-view/side-data";
import { images } from "@/entries";
import { depthLayersOf, hasSideStars } from "@/astronomy";

export const getStaticPaths = (async () => {
  const all = await images();
  return all
    .filter(hasSideStars)
    .map((image) => ({ params: { slug: image.id }, props: { image } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const layers = depthLayersOf(props.image)!();
  const file = sideStarsFile(starsOnAxis(layers), layers.photographedStars!);
  return new Response(file, {
    headers: { "Content-Type": "application/octet-stream" },
  });
};
