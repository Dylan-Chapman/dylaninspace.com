// The site's glyph as the icon iPhones and iPads show when the site is saved
// to the home screen.
import type { APIRoute } from "astro";
import config from "@/config.mjs";
import { touchIcon } from "@/utils/glyphs/glyph-images";

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await touchIcon(config.glyph)), {
    headers: { "Content-Type": "image/png" },
  });
