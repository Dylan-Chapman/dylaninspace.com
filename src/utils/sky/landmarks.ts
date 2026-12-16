/**
 * The stars and patterns of stars people know, for finding a photograph's
 * place from them.
 */
import { figures, separation, starNames, type Point } from "@/utils/sky/chart";
import { highestAltitude } from "@/utils/sky/horizon";

export interface Landmark {
  /**
   * Its name as a sentence would use it, such as "the Pleiades" or "Dubhe,
   * in the Big Dipper's bowl".
   */
  name: string;
  /** Its name as a chart prints it beside its star, when that's different. */
  label?: string;
  /** Its right ascension and declination, in degrees. */
  point: Point;
  magnitude: number;
  /** The name of the pattern it's in, as the chart prints it. */
  pattern?: string;
  /**
   * Every star it's made of, when it's a group of stars such as the
   * Pleiades, so a chart can highlight them all with its name.
   */
  members?: Point[];
}

function named(name: string): Landmark {
  const star = starNames.find((star) => star[3] === name);
  if (!star) throw new Error(`No star is named ${name} in star-names.json`);
  const [ra, dec, magnitude] = star;
  return { name, point: [ra, dec], magnitude };
}

const star = (name: string) => named(name).point;

/**
 * The brightest stars, Polaris and the Pleiades, by the names people know
 * them by. The Pleiades are at their brightest star, the only one the
 * horizon view shows, and together they're about as bright as a star of
 * magnitude 1.6. Their members are the six stars most people can see.
 */
export const namedStars: Landmark[] = [
  ...[
    "Sirius",
    "Canopus",
    "Arcturus",
    "Vega",
    "Capella",
    "Rigel",
    "Procyon",
    "Betelgeuse",
    "Altair",
    "Aldebaran",
    "Antares",
    "Spica",
    "Pollux",
    "Fomalhaut",
    "Deneb",
    "Regulus",
    "Polaris",
  ].map(named),
  {
    name: "the Pleiades",
    label: "Pleiades",
    point: [56.871, 24.105],
    magnitude: 1.6,
    members: [
      star("Alcyone"),
      star("Atlas"),
      star("Electra"),
      star("Maia"),
      // Merope and Taygeta, which have no names in star-names.json.
      [56.582, 23.948],
      [56.302, 24.467],
    ],
  },
];

// Lower than this, in degrees above the horizon, a star is dimmed by the air
// and hidden by trees and hills too often to find anything from.
const LOWEST = 10;

/** Whether a point gets high enough to see easily from a latitude. */
export const risesHighEnough = ([, dec]: Point, latitude: number) =>
  highestAltitude(dec, latitude) >= LOWEST;

export interface Pattern {
  /** Its name as the chart prints it, such as "Big Dipper". */
  name: string;
  /** Its name as a sentence uses it, when that's different. */
  called?: string;
  lines: Point[][];
  /**
   * The constellation it's named for, so the chart doesn't draw and name
   * both.
   */
  constellation?: string;
  /**
   * Where some of its stars are in it, as a sentence says it, by the star's
   * name. Any other star is just "in" the pattern.
   */
  places?: Record<string, string>;
}

const BOWL = "in the Big Dipper’s bowl";
const HANDLE = "in the Big Dipper’s handle";
const W_ENDS = "at one end of Cassiopeia’s W";
const CROSS_ARMS = "at one end of the Northern Cross’s arms";
const FEET = "at Gemini’s feet";
const SQUARE = "at a corner of the Great Square";

/** The patterns of stars people know, and the ones near popular targets. */
export const patterns: Pattern[] = [
  {
    name: "Big Dipper",
    called: "the Big Dipper",
    lines: [
      [
        star("Megrez"),
        star("Dubhe"),
        star("Merak"),
        star("Phecda"),
        star("Megrez"),
        star("Alioth"),
        star("Mizar"),
        star("Alkaid"),
      ],
    ],
    places: {
      Dubhe: BOWL,
      Merak: BOWL,
      Phecda: BOWL,
      Megrez: BOWL,
      Alioth: HANDLE,
      Mizar: HANDLE,
      Alkaid: "at the end of the Big Dipper’s handle",
    },
  },
  {
    name: "Cassiopeia",
    called: "Cassiopeia’s W",
    lines: figures.Cas,
    constellation: "Cas",
    places: { Caph: W_ENDS, Segin: W_ENDS },
  },
  { name: "Orion", lines: figures.Ori, constellation: "Ori" },
  { name: "Leo", lines: figures.Leo, constellation: "Leo" },
  { name: "Scorpius", lines: figures.Sco, constellation: "Sco" },
  {
    name: "Summer Triangle",
    called: "the Summer Triangle",
    lines: [[star("Vega"), star("Deneb"), star("Altair"), star("Vega")]],
  },
  {
    name: "Northern Cross",
    called: "the Northern Cross",
    lines: [
      [star("Deneb"), star("Sadr"), star("Albireo")],
      [star("Aljanah"), star("Sadr"), star("Fawaris")],
    ],
    places: {
      Sadr: "at the middle of the Northern Cross",
      Albireo: "at the foot of the Northern Cross",
      Aljanah: CROSS_ARMS,
      Fawaris: CROSS_ARMS,
    },
  },
  {
    name: "Gemini",
    lines: figures.Gem,
    constellation: "Gem",
    places: { Propus: FEET, Tejat: FEET, Alhena: FEET },
  },
  {
    name: "Great Square",
    called: "the Great Square",
    lines: [
      [
        star("Alpheratz"),
        star("Scheat"),
        star("Markab"),
        star("Algenib"),
        star("Alpheratz"),
      ],
    ],
    places: {
      Alpheratz: SQUARE,
      Scheat: SQUARE,
      Markab: SQUARE,
      Algenib: SQUARE,
    },
  },
  {
    // The line of stars from a corner of the Great Square, the part of
    // Andromeda people find.
    name: "Andromeda",
    lines: [
      [
        star("Alpheratz"),
        // Delta Andromedae, which has no name of its own.
        [9.832, 30.861],
        star("Mirach"),
        star("Almach"),
      ],
    ],
    constellation: "And",
  },
  { name: "Cepheus", lines: figures.Cep, constellation: "Cep" },
  { name: "Auriga", lines: figures.Aur, constellation: "Aur" },
];

// Fainter than this, a pattern's star is too hard to pick out to start from.
const FAINTEST = 3.5;
// A pattern's star this close to a landmark people know better, in degrees,
// such as the stars of Orion's Belt, is left to that landmark.
const BESIDE = 2;

const known: Landmark[] = [
  ...namedStars,
  // At Alnilam, the middle star of the three, which together are about as
  // bright as a star of magnitude 0.7.
  {
    name: "Orion’s Belt",
    point: star("Alnilam"),
    magnitude: 0.7,
    pattern: "Orion",
  },
];

/**
 * The named stars at the corners of a pattern's lines that are bright
 * enough to start from, each with where it is in the pattern.
 */
function starsOf({ name, called = name, lines, places = {} }: Pattern) {
  const corners = lines.flat();
  return starNames.flatMap(([ra, dec, magnitude, star]): Landmark[] => {
    const point: Point = [ra, dec];
    const inPattern = corners.some((corner) => separation(corner, point) < 0.2);
    const nearKnown = known.some(
      (landmark) => separation(landmark.point, point) < BESIDE,
    );
    if (magnitude > FAINTEST || !inPattern || nearKnown) return [];
    return [
      {
        name: `${star}, ${places[star] ?? `in ${called}`}`,
        label: star,
        point,
        magnitude,
        pattern: name,
      },
    ];
  });
}

/**
 * The named stars, Orion's Belt, and the bright stars of the patterns, each
 * star once, in the first pattern it's in.
 */
export const landmarks: Landmark[] = [
  ...known,
  ...patterns
    .flatMap(starsOf)
    .filter(
      (landmark, i, all) =>
        all.findIndex(({ label }) => label === landmark.label) === i,
    ),
];
