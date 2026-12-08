/**
 * Fetches the details of the stars the reader points at or chooses, such as
 * their names and Gaia's measurements, which the star panel describes.
 */
import { STARS_PER_GROUP, type StarDetails } from "@/utils/stars";

// How long to wait for a group of star details, in milliseconds, before
// describing a chosen star without them.
const DETAILS_MS = 4000;

/**
 * Fetches a star's details from the groups in `folder`, the first group at
 * `${folder}/0.json`, and none if the image has no details. Each group is
 * fetched the first time the reader points at or chooses a star in it. A
 * group that fails to load, or takes too long, is asked for again the next
 * time.
 */
export function starDetailsFrom(folder?: string) {
  const groups = new Map<number, Promise<StarDetails[] | undefined>>();
  return async function detailsOf(
    star: number,
  ): Promise<StarDetails | undefined> {
    if (!folder) return undefined;
    const group = Math.floor(star / STARS_PER_GROUP);
    let fetched = groups.get(group);
    if (!fetched) {
      fetched = fetch(`${folder}/${group}.json`, {
        signal: AbortSignal.timeout(DETAILS_MS),
      })
        .then((response) => (response.ok ? response.json() : undefined))
        .catch(() => undefined);
      groups.set(group, fetched);
      fetched.then((list) => list || groups.delete(group));
    }
    return (await fetched)?.[star % STARS_PER_GROUP];
  };
}
