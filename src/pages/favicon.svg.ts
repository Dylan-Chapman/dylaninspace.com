// The site's glyph as the favicon in browsers that show SVG icons.
import type { APIRoute } from "astro";
import config from "@/config.mjs";
import { faviconSvg } from "@/utils/glyphs/glyph-images";

export const GET: APIRoute = async () =>
  new Response(await faviconSvg(config.glyph), {
    headers: { "Content-Type": "image/svg+xml" },
  });
