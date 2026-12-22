/**
 * An image's star details, one group of stars at a time, for the panel that
 * describes a star the reader chooses in its 3D view. The first group in
 * star-details.json is at /photography/<slug>/stars/0.json, the next at 1.json,
 * and so on. Only images with star details get these.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { images } from "@/entries";
import { starDetailGroups, starDetailsFileOf } from "@/astronomy";

export const getStaticPaths = (async () => {
  const all = await images();
  return all.flatMap((image) => {
    const file = starDetailsFileOf(image);
    if (!file) return [];
    return starDetailGroups(file).map((stars, group) => ({
      params: { slug: image.id, group: String(group) },
      props: { stars },
    }));
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => Response.json(props.stars);
