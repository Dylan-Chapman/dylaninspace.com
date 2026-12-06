/**
 * The sample Rosette's stars, for the depth view on the image shell. Built
 * only by the dev server, like the shells themselves.
 */
import fs from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";

export const getStaticPaths = (() =>
  import.meta.env.DEV
    ? [{ params: { file: "rosette-stars.bin" } }]
    : []) satisfies GetStaticPaths;

export const GET: APIRoute = () =>
  new Response(fs.readFileSync("samples/images/the-rosette-nebula/stars.bin"), {
    headers: { "Content-Type": "application/octet-stream" },
  });
