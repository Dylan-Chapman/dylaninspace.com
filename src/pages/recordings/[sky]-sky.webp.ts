/** The skies behind recordings' landscapes, each one picture that every recording under it shares. */
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { SKY_PICTURES } from "@/components/recordings/landscape/sky-pictures";
import { SKIES, type SkyName } from "@/utils/recording-skies";
import { remembered } from "@/utils/remembered";

export const getStaticPaths = (() =>
  SKIES.map((sky) => ({
    params: { sky },
    props: { sky },
  }))) satisfies GetStaticPaths;

const draw = async (sky: SkyName) =>
  sharp(Buffer.from(SKY_PICTURES[sky].draw()))
    .webp({ quality: 90, smartSubsample: true })
    .toBuffer();

const picture = import.meta.env.DEV ? remembered(draw, (sky) => sky) : draw;

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await picture(props.sky as SkyName)), {
    headers: { "Content-Type": "image/webp" },
  });
