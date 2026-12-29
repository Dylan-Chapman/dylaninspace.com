/** The night sky behind recordings' landscapes, as one picture they share. */
import type { APIRoute } from "astro";
import sharp from "sharp";
import { nightSky } from "@/components/recordings/landscape/night-sky";

export const GET: APIRoute = async () => {
  const image = await sharp(Buffer.from(nightSky()))
    .webp({ quality: 90, smartSubsample: true })
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
