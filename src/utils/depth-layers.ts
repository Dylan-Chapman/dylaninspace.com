/** What an image's depth figure places along the line from Earth: its objects, the galaxies behind and the stars. */
import type { GalaxyBehind } from "./galaxies-behind.ts";
import type { CatalogObject } from "./object-size.ts";
import { outlineOnPhotograph } from "./other-objects.ts";
import type { PlateSolve, Stars } from "./stars.ts";

type Outline = ReturnType<typeof outlineOnPhotograph>;

/**
 * An outline the entry gives itself, in the photograph's pixels: its middle,
 * its whole width and height, and how many degrees it's turned clockwise.
 */
interface GivenOutline {
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

/** One of the objects an entry lists, with what the entry and the catalog say about it. */
interface Listed {
  name: string;
  distance?: number;
  outline?: GivenOutline;
  catalog?: CatalogObject;
}

/** A spot on the photograph, in its pixels, and how far away it is in light-years. */
interface Placed {
  x: number;
  y: number;
  distance: number;
}

export interface DepthLayers {
  /** The photographed object first, then the others the entry lists that can be placed. */
  objects: { name: string; distance: number; outline: Outline }[];
  /** The galaxies behind, with the radius of their outline in the photograph's pixels. */
  behind: (Placed & { radius: number })[];
  /** The stars on the photograph bright enough to draw, with their Gaia G magnitude. */
  stars: (Placed & { magnitude: number })[];
}

// Fainter stars, or more of them, build up near Earth, where the layers are
// smallest, into a solid patch rather than shading. Judged by eye on the
// Pinwheel and on Auriga, a field in the Milky Way with 41,000 such stars.
const FAINTEST_STAR = 16;
export const MOST_STARS = 2000;

/**
 * The layers of a photograph `width` by `height` pixels: the objects the
 * entry lists, the photographed one first, the galaxies behind at the
 * distance their light has traveled, and the stars at their distance from
 * Gaia, the brightest first. An object is placed at the entry's distance and
 * outline when it gives them, and otherwise at SIMBAD's; one with neither
 * can't be placed, so it's left out, and so are stars past the photograph's
 * edges.
 */
export function depthLayers({
  objects,
  behind,
  stars,
  solve,
  width,
  height,
}: {
  objects: Listed[];
  behind: GalaxyBehind[];
  stars?: Stars;
  solve: PlateSolve;
  width: number;
  height: number;
}): DepthLayers {
  const inside = (x: number, y: number) =>
    x >= 0 && x <= width && y >= 0 && y <= height;
  return {
    objects: objects.flatMap(({ name, distance, outline, catalog }) => {
      const at = distance ?? catalog?.distance?.lightYears;
      const drawn = outline
        ? {
            x: outline.x,
            y: outline.y,
            rx: outline.width / 2,
            ry: outline.height / 2,
            rotation: outline.angle ?? 0,
          }
        : catalog && outlineOnPhotograph(catalog, solve);
      return at && drawn ? [{ name, distance: at, outline: drawn }] : [];
    }),
    behind: behind.map((galaxy) => {
      const { x, y, rx } = outlineOnPhotograph(galaxy, solve);
      return { x, y, radius: rx, distance: galaxy.lightTravelYears };
    }),
    stars: stars
      ? Array.from({ length: stars.count }, (_, i) => ({
          x: stars.x[i],
          y: stars.y[i],
          distance: stars.distance[i],
          magnitude: stars.magnitude[i] / 1000,
        }))
          .filter(
            ({ x, y, magnitude }) => magnitude < FAINTEST_STAR && inside(x, y),
          )
          .sort((a, b) => a.magnitude - b.magnitude)
          .slice(0, MOST_STARS)
      : [],
  };
}
