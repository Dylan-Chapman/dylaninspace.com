/** The skies that recordings have behind their landscapes, each as one picture they share. */
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { nightSky } from "@/components/recordings/landscape/night-sky";
import { recordings } from "@/entries";
import type { Sky } from "@/utils/skies";

const DRAWINGS: Record<Sky, () => string> = { night: nightSky };

export const getStaticPaths = (async () => {
  const chosen = (await recordings()).flatMap(({ data }) => data.sky ?? []);
  return [...new Set(chosen)].map((sky) => ({ params: { sky } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const drawing = DRAWINGS[params.sky as Sky]();
  const image = await sharp(Buffer.from(drawing))
    .webp({ quality: 90, smartSubsample: true })
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
