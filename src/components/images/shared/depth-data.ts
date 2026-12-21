/** What an image's page gives the viewer for its 3D view, besides the photographs. */
import type { PlateSolve } from "@/utils/stars";

export interface DepthData {
  /** Where to fetch the stars. */
  stars: string;
  /**
   * The folder of star details, if the image has them; without them, a star
   * is described by its distance alone.
   */
  details?: string;
  /**
   * Where to fetch the sky the trip in from the ground starts from, if the
   * photograph climbs high enough for one.
   */
  sky?: string;
  /** How far away the photographed object is, in light-years. */
  distance: number;
  /** What to call the photographed object, such as "the Rosette Nebula". */
  name: string;
  /** Whether the photographed object is another galaxy. */
  galaxy?: boolean;
  plateSolve: PlateSolve;
}
