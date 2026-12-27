/** Some of the photograph's objects and stars that a link in an image's text shows together, with none of them chosen. */
import type { ObjectInView } from "@/utils/other-objects";

/** A point on the sky, its right ascension and declination in degrees. */
export interface SkyPoint {
  ra: number;
  dec: number;
}

export interface Group {
  /** Takes in the galaxies far behind the photographed object, but not the quasars, which look like stars. */
  behind?: boolean;
  /** Objects, by the names the entry or behind.json lists them under in SIMBAD. */
  objects?: string[];
  stars?: SkyPoint[];
}

type GroupedBy = Pick<ObjectInView, "simbad" | "behind" | "quasar">;

const groupHas = (
  group: Group | undefined,
  { simbad, behind, quasar }: GroupedBy,
) =>
  Boolean(
    group &&
    ((group.behind && behind && !quasar) || group.objects?.includes(simbad)),
  );

/** Which of the photograph's objects a group takes in, by their places in the list. */
export const objectsIn = (group: Group | undefined, objects: GroupedBy[]) =>
  objects.flatMap((object, i) => (groupHas(group, object) ? [i] : []));

/**
 * What N chooses after `from` among `order`, or with `step` -1 the one
 * before. From nothing chosen, or something outside the order, it starts at
 * one end; past the other end it's -1, nothing, so the next step starts again.
 */
export function stepThrough(order: number[], from: number, step: 1 | -1) {
  const at = order.indexOf(from);
  const next = at >= 0 ? at + step : step > 0 ? 0 : order.length - 1;
  return order[next] ?? -1;
}
