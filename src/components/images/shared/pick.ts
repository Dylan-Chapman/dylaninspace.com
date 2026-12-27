/** One of the things an image's entry lists as worth finding in its photograph. */
import type { TracedOutline } from "@/utils/other-objects";
import type { SkyPoint } from "./group";

/** A scientific paper about one of them, for readers who want to know more. */
export interface Paper {
  /** Who wrote it and when, such as "Li et al. (2006)". */
  by: string;
  href: string;
}

export interface ThingToFind {
  /** What the list calls it, such as "18 Aurigae and the star beside it". */
  name: string;
  /** A sentence or two on why it's worth finding. */
  why: string;
  /** Objects, by their names in SIMBAD, or a place the entry outlines, by the pick's own name. */
  objects: string[];
  /** Its star, or the stars of a pair, with the one to describe first. */
  stars: SkyPoint[];
  /** The outline of a place no catalog lists, such as a pillar in a nebula. */
  outline?: TracedOutline;
  paper?: Paper;
  /** The title of its article on English Wikipedia, or of one about its kind, for something whose article no catalog gives. */
  wikipedia?: string;
  /** Leaves it out of the 3D view, such as a jet from a star, which the starless photograph would show without the star. */
  photographOnly?: boolean;
}
