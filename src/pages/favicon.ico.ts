// The site's glyph as the favicon in browsers that don't show SVG icons.
import type { APIRoute } from "astro";
import config from "@/config.mjs";
import { faviconIco } from "@/utils/glyphs/glyph-images";

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await faviconIco(config.glyph)), {
    headers: { "Content-Type": "image/x-icon" },
  });
