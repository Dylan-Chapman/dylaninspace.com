/** One of the things an image's entry lists as worth finding in its photograph. */
import type { SkyPoint } from "./group";

export interface ThingToFind {
  /** What the list calls it, such as "18 Aurigae and the star beside it". */
  name: string;
  /** A sentence or two on why it's worth finding. */
  why: string;
  /** Objects, by their names in SIMBAD. */
  objects: string[];
  /** Its star, or the stars of a pair, with the one to describe first. */
  stars: SkyPoint[];
}
