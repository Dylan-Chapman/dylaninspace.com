/**
 * The sample Rosette's star details, one group of stars at a time, for the
 * 3D view on the image shell. Built only by the dev server, like the shells
 * themselves.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { starDetailGroups } from "@/astronomy";

export const getStaticPaths = (() =>
  import.meta.env.DEV
    ? starDetailGroups(
        "samples/images/the-rosette-nebula/star-details.json",
      ).map((stars, group) => ({
        params: { group: String(group) },
        props: { stars },
      }))
    : []) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => Response.json(props.stars);
