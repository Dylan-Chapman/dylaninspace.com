/** The night sky behind recordings' landscapes, as one picture they share. */
import type { APIRoute } from "astro";
import sharp from "sharp";
import { nightSky } from "@/components/recordings/landscape/night-sky";
import { remembered } from "@/utils/remembered";

const draw = async () =>
  sharp(Buffer.from(nightSky()))
    .webp({ quality: 90, smartSubsample: true })
    .toBuffer();

const picture = import.meta.env.DEV
  ? remembered(draw, () => "night sky")
  : draw;

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await picture()), {
    headers: { "Content-Type": "image/webp" },
  });
