// The share image for a piece or a recording, drawn from its glyph, and the
// site's own, drawn from the site's glyph, which every page without one of its
// own uses. An image entry's share image is its photograph.
import type { APIRoute, GetStaticPaths } from "astro";
import config from "@/config.mjs";
import { glyphOf, pieces, recordings } from "@/entries";
import { shareImage } from "@/utils/glyphs/glyph-images";
import type { GlyphChoice } from "@/utils/glyphs/glyph";

export const getStaticPaths = (async () => [
  { params: { name: "site" }, props: { glyph: config.glyph } },
  ...(await pieces()).map((piece) => ({
    params: { name: `writing/${piece.id}` },
    props: { glyph: glyphOf(piece) },
  })),
  ...(await recordings()).map((recording) => ({
    params: { name: `recordings/${recording.id}` },
    props: { glyph: glyphOf(recording) },
  })),
]) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await shareImage(props.glyph as GlyphChoice)), {
    headers: { "Content-Type": "image/png" },
  });
