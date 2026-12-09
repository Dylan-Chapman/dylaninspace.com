/**
 * The stars and patterns of stars most people know, for finding a
 * photograph's place from them.
 */
import { figures, type Point } from "@/utils/sky/chart";
import { highestAltitude } from "@/utils/sky/horizon";

export interface Landmark {
  /** Its name as a sentence would use it, such as "the Pleiades". */
  name: string;
  /** Its name as a chart prints it beside its star, when that's different. */
  label?: string;
  /** Its right ascension and declination, in degrees. */
  point: Point;
}

/**
 * The brightest stars, Polaris and the Pleiades, by the names people know
 * them by. The Pleiades are at their brightest star, the only one the
 * horizon view shows.
 */
export const namedStars: Landmark[] = [
  { name: "Sirius", point: [101.287, -16.716] },
  { name: "Canopus", point: [95.988, -52.696] },
  { name: "Arcturus", point: [213.915, 19.182] },
  { name: "Vega", point: [279.235, 38.784] },
  { name: "Capella", point: [79.172, 45.998] },
  { name: "Rigel", point: [78.634, -8.202] },
  { name: "Procyon", point: [114.825, 5.225] },
  { name: "Betelgeuse", point: [88.793, 7.407] },
  { name: "Altair", point: [297.696, 8.868] },
  { name: "Aldebaran", point: [68.98, 16.509] },
  { name: "Antares", point: [247.352, -26.432] },
  { name: "Spica", point: [201.298, -11.161] },
  { name: "Pollux", point: [116.329, 28.026] },
  { name: "Fomalhaut", point: [344.413, -29.622] },
  { name: "Deneb", point: [310.358, 45.28] },
  { name: "Regulus", point: [152.093, 11.967] },
  { name: "Polaris", point: [37.954, 89.264] },
  { name: "the Pleiades", label: "Pleiades", point: [56.871, 24.105] },
];

// Lower than this, in degrees above the horizon, a star is dimmed by the air
// and hidden by trees and hills too often to find anything from.
const LOWEST = 10;

/** Whether a point on the sky gets high enough to see easily from a latitude. */
export const risesHighEnough = ([, dec]: Point, latitude: number) =>
  highestAltitude(dec, latitude) >= LOWEST;

const star = (name: string) =>
  namedStars.find((named) => named.name === name)!.point;

const megrez: Point = [183.857, 57.033];
const alkaid: Point = [206.885, 49.313];

/**
 * The patterns of stars most people know, each with the constellation it
 * is, when it's a whole one, so it isn't drawn twice.
 */
export const patterns: {
  name: string;
  lines: Point[][];
  constellation?: string;
}[] = [
  {
    name: "Big Dipper",
    lines: [
      [
        megrez,
        [165.932, 61.751], // Dubhe
        [165.46, 56.382], // Merak
        [178.458, 53.695], // Phecda
        megrez,
        [193.507, 55.96], // Alioth
        [200.981, 54.925], // Mizar
        alkaid,
      ],
    ],
  },
  { name: "Cassiopeia", lines: figures.Cas, constellation: "Cas" },
  { name: "Orion", lines: figures.Ori, constellation: "Ori" },
  { name: "Leo", lines: figures.Leo, constellation: "Leo" },
  { name: "Scorpius", lines: figures.Sco, constellation: "Sco" },
  {
    name: "Summer Triangle",
    lines: [[star("Vega"), star("Deneb"), star("Altair"), star("Vega")]],
  },
];

/** The named stars, and the parts of patterns that are easy to pick out. */
export const landmarks: Landmark[] = [
  ...namedStars,
  {
    name: "the end of the Big Dipper’s handle",
    label: "Alkaid",
    point: alkaid,
  },
  // Alnilam, the middle star of the three.
  { name: "Orion’s Belt", point: [84.053, -1.202] },
  // Navi, the middle star of the five.
  { name: "Cassiopeia’s W", point: [14.177, 60.717] },
];
