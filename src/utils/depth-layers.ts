/** What an image's depth figure places along the line from Earth: its objects, the galaxies behind and the stars. */
import type { GalaxyBehind } from "./galaxies-behind.ts";
import type { CatalogObject } from "./object-size.ts";
import { readableName } from "./object-size.ts";
import { outlineOnPhotograph, type OtherObject } from "./other-objects.ts";
import type { PlateSolve, Stars } from "./stars.ts";

type Outline = ReturnType<typeof outlineOnPhotograph>;

/** A spot on the photograph, in its pixels, and how far away it is in light-years. */
interface Placed {
  x: number;
  y: number;
  distance: number;
}

export interface DepthLayers {
  /** The photographed object first, then the others the entry lists that have a distance. */
  objects: { name: string; distance: number; outline: Outline }[];
  /** The galaxies behind, with the radius of their outline in the photograph's pixels. */
  behind: (Placed & { radius: number })[];
  /** The stars on the photograph bright enough to draw, with their Gaia G magnitude. */
  stars: (Placed & { magnitude: number })[];
}

// Fainter stars would crowd the figure with dots and hide the objects
// behind them. Judged by eye on the Pinwheel, where this leaves about 750.
const FAINTEST_STAR = 16;

/**
 * The layers of a photograph `width` by `height` pixels: the photographed
 * object at the entry's distance, the others at their distance in SIMBAD,
 * the galaxies behind at the distance their light has traveled, and the
 * stars at their distance from Gaia. An object SIMBAD gives no distance for
 * can't be placed, so it's left out, and so are stars past the photograph's
 * edges.
 */
export function depthLayers({
  main,
  others,
  behind,
  stars,
  solve,
  width,
  height,
}: {
  main: { name: string; distance: number; catalog: CatalogObject };
  others: OtherObject[];
  behind: GalaxyBehind[];
  stars?: Stars;
  solve: PlateSolve;
  width: number;
  height: number;
}): DepthLayers {
  const listed = others.flatMap(({ simbad, catalog }) =>
    catalog.distance
      ? [
          {
            name: readableName(simbad),
            distance: catalog.distance.lightYears,
            outline: outlineOnPhotograph(catalog, solve),
          },
        ]
      : [],
  );
  const inside = (x: number, y: number) =>
    x >= 0 && x <= width && y >= 0 && y <= height;
  return {
    objects: [
      {
        name: main.name,
        distance: main.distance,
        outline: outlineOnPhotograph(main.catalog, solve),
      },
      ...listed,
    ],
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
        })).filter(
          ({ x, y, magnitude }) => magnitude < FAINTEST_STAR && inside(x, y),
        )
      : [],
  };
}
