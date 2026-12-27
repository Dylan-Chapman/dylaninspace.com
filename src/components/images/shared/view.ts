/** What the reader is looking at in the viewer, as its address says it. */
import type { Group, SkyPoint } from "./group";

/**
 * Where the reader is, in terms that stay true if the photograph is cropped
 * or saved at another size: how far from Earth, in light-years, and the
 * right ascension and declination, in degrees, of the point of the sky in
 * the middle of the view.
 */
interface Place {
  lightYears: number;
  ra: number;
  dec: number;
}

/**
 * What the reader is looking at: where they are, or nothing at Earth, and
 * the star they've chosen, if any, by its right ascension and declination in
 * degrees, or the object they've chosen, by the name the entry lists it
 * under. On the trip in from the ground, before Earth, `sky` says how far
 * through it they are, from 0 on the ground to 1 at Earth. `group` is what a
 * link in the image's text shows together. `to` names the object that a trip
 * to one of the other objects goes to, by the name the entry lists it under.
 */
export interface View {
  to?: string;
  place?: Place;
  star?: SkyPoint;
  object?: string;
  sky?: number;
  group?: Group;
  /** Going through what the entry lists as worth finding, with the list open when nothing is chosen. */
  worthFinding?: boolean;
}
