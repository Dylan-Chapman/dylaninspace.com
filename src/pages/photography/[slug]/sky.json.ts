/**
 * The sky an image's 3D view starts its trip from: the first panel of its
 * finder chart, reaching past the panel's edges, with the panel's hills,
 * worked out from its plate solve. Only images with a 3D view whose
 * photograph climbs high enough at the site's latitude get one.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { finderHills } from "@/components/images/finder-chart/hills";
import config from "@/config.mjs";
import { images, type ImageEntry } from "@/entries";
import { hasTripSky } from "@/astronomy";
import { tripSkyFor } from "@/utils/sky/trip-sky";

export const getStaticPaths = (async () => {
  const all = await images();
  return all
    .filter(hasTripSky)
    .map((image) => ({ params: { slug: image.id }, props: { image } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { data } = props.image as ImageEntry;
  const sky = tripSkyFor(
    data["plate-solve"]!,
    data.image.width,
    data.image.height,
    config.latitude,
    data.title,
  );
  return Response.json({ ...sky, hills: finderHills() });
};
