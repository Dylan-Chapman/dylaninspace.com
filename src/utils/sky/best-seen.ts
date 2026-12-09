/**
 * When and where to look for a point on the sky from a northern latitude: the
 * month it's highest in the evening, and how high and which way it is then.
 */
import { facingFor, highestAltitude } from "@/utils/sky/horizon";

/** The hour of the evening the months are worked out for, in local time. */
const EVENING = 21;

// The sun moves about 0.986° east along the sky each day, and crosses
// right ascension 0° at the March equinox, about March 20.
const DEGREES_A_DAY = 360 / 365.2422;
const MARCH_EQUINOX = Date.UTC(2001, 2, 20);
const DAY = 24 * 60 * 60 * 1000;

/**
 * The date in the year when a right ascension is highest in the sky at the
 * evening hour.
 */
export function dateHighest(ra: number) {
  const degrees = (((ra - (EVENING - 12) * 15) % 360) + 360) % 360;
  return new Date(MARCH_EQUINOX + (degrees / DEGREES_A_DAY) * DAY);
}

/**
 * When a point on the sky is highest in the evening from a northern latitude,
 * and where.
 */
export interface Highest {
  /** The month it's highest in the evening, such as "February". */
  month: string;
  facing: "south" | "north";
  /** How high it gets, in degrees above the horizon. */
  altitude: number;
  /** Whether it never sets. */
  allYear: boolean;
}

/**
 * When and where a point on the sky is highest, or nothing if it never rises.
 */
export function whenHighest(
  ra: number,
  dec: number,
  latitude: number,
): Highest | undefined {
  if (dec < latitude - 90) return undefined;
  return {
    month: dateHighest(ra).toLocaleString("en-US", {
      month: "long",
      timeZone: "UTC",
    }),
    facing: facingFor(dec, latitude),
    altitude: highestAltitude(dec, latitude),
    allYear: dec > 90 - latitude,
  };
}

/**
 * When and where to look for a point on the sky from a northern latitude,
 * such as "February evenings, high in the south". A point that never sets
 * says so, and one that never rises has no answer.
 */
export function bestSeen(ra: number, dec: number, latitude: number) {
  const highest = whenHighest(ra, dec, latitude);
  if (!highest) return undefined;
  const { month, facing, altitude, allYear } = highest;
  const where =
    altitude >= 80
      ? "nearly overhead"
      : altitude >= 55
        ? `high in the ${facing}`
        : altitude >= 25
          ? `in the ${facing}`
          : `low in the ${facing}`;
  if (allYear) return `All year, highest on ${month} evenings, ${where}`;
  return `${month} evenings, ${where}`;
}
