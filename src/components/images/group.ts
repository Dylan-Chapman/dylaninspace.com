/** Some of the photograph's objects and stars that a link in an image's text shows together, with none of them chosen. */
import type { ObjectInView } from "@/utils/other-objects";

/** A point on the sky, its right ascension and declination in degrees. */
export interface SkyPoint {
  ra: number;
  dec: number;
}

export interface Group {
  /** Takes in the galaxies far behind the photographed object. */
  behind?: boolean;
  /** Objects, by the names the entry or behind.json lists them under in SIMBAD. */
  objects?: string[];
  stars?: SkyPoint[];
}

/** Whether a group takes in one of the photograph's objects. */
export const groupHas = (
  group: Group | undefined,
  { simbad, behind }: Pick<ObjectInView, "simbad" | "behind">,
) =>
  Boolean(
    group && ((group.behind && behind) || group.objects?.includes(simbad)),
  );
