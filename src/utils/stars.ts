/** An image's stars: its plate solve, stars.bin and the star details. */
// Nothing here uses Node, so browser scripts can import it.

/**
 * Where a photograph points on the sky, from a plate solve. The names are a
 * FITS header's, but pixels are counted as PixInsight's astrometric solution
 * counts them: from the photograph's top-left corner, with y increasing
 * downward, so the middle of the top-left pixel is at (0.5, 0.5).
 */
export interface PlateSolve {
  /** The reference pixel. */
  CRPIX1: number;
  CRPIX2: number;
  /** The right ascension and declination at the reference pixel, in degrees. */
  CRVAL1: number;
  CRVAL2: number;
  /** How many degrees of sky one pixel spans, east and north, along x and y. */
  CD1_1: number;
  CD1_2: number;
  CD2_1: number;
  CD2_2: number;
}

const RADIANS = Math.PI / 180;

/**
 * Where a point on the sky falls on the photograph, in pixels. The plate solve
 * is a gnomonic projection, the same one a pinhole camera makes.
 */
export function skyToPixel(
  solve: PlateSolve,
  ra: number,
  dec: number,
): [number, number] {
  const a = ra * RADIANS;
  const d = dec * RADIANS;
  const a0 = solve.CRVAL1 * RADIANS;
  const d0 = solve.CRVAL2 * RADIANS;
  const cosC =
    Math.sin(d) * Math.sin(d0) + Math.cos(d) * Math.cos(d0) * Math.cos(a - a0);
  // Degrees east and north of the reference point, on the plane that touches
  // the sky there.
  const east = (Math.cos(d) * Math.sin(a - a0)) / cosC / RADIANS;
  const north =
    (Math.sin(d) * Math.cos(d0) -
      Math.cos(d) * Math.sin(d0) * Math.cos(a - a0)) /
    cosC /
    RADIANS;
  const { CD1_1, CD1_2, CD2_1, CD2_2 } = solve;
  const det = CD1_1 * CD2_2 - CD1_2 * CD2_1;
  return [
    solve.CRPIX1 + (CD2_2 * east - CD1_2 * north) / det,
    solve.CRPIX2 + (CD1_1 * north - CD2_1 * east) / det,
  ];
}

/**
 * A point of light far beyond our galaxy, such as a quasar or a bright star of
 * the photographed galaxy, that the starless photograph lost with the stars:
 * where it is in the photograph's pixels, its Gaia G magnitude, and its color
 * (BP − RP) when Gaia measured one.
 */
export interface DistantLight {
  x: number;
  y: number;
  magnitude: number;
  color?: number;
}

/** How large a pixel of the photograph is on the sky, in degrees across a square of the same area. */
export const degreesPerPixel = ({ CD1_1, CD1_2, CD2_1, CD2_2 }: PlateSolve) =>
  Math.sqrt(Math.abs(CD1_1 * CD2_2 - CD1_2 * CD2_1));

/** The right ascension and declination, in degrees, at a pixel. */
export function pixelToSky(
  solve: PlateSolve,
  x: number,
  y: number,
): [number, number] {
  const dx = x - solve.CRPIX1;
  const dy = y - solve.CRPIX2;
  const east = (solve.CD1_1 * dx + solve.CD1_2 * dy) * RADIANS;
  const north = (solve.CD2_1 * dx + solve.CD2_2 * dy) * RADIANS;
  const a0 = solve.CRVAL1 * RADIANS;
  const d0 = solve.CRVAL2 * RADIANS;
  const denominator = Math.cos(d0) - north * Math.sin(d0);
  const a = a0 + Math.atan2(east, denominator);
  const d = Math.atan2(
    Math.sin(d0) + north * Math.cos(d0),
    Math.hypot(east, denominator),
  );
  return [(((a / RADIANS) % 360) + 360) % 360, d / RADIANS];
}

/**
 * How a star of magnitude 13 looks on the photograph: the light its brightest
 * pixel adds, and how many pixels its light would fill at that brightness.
 * Light is counted as the 3D view adds it, so a pixel with light L is filled
 * 1 − e^(−L) of the way to white.
 */
export interface PhotographedStar {
  peak: number;
  spread: number;
}

// A photograph's stretch shows a star one magnitude brighter with about 1.7
// times the light, rather than 2.5 times. Measured on the Rosette's
// photograph.
export const STRETCH = 0.59;

/**
 * The stars, one array per property, brightest first. A star's index is the
 * same in every array.
 */
export interface Stars {
  count: number;
  photographed: PhotographedStar;
  /** The size of the photograph file the stars were placed on, in pixels. */
  placedOn: { width: number; height: number };
  /** Where each star falls on the photograph, in pixels, counted as in the plate solve. */
  x: Float32Array;
  y: Float32Array;
  /** The most likely distance, in whole light-years. */
  distance: Float32Array;
  /**
   * The range the distance probably lies in: there's a 68% chance it's
   * between these, in whole light-years.
   */
  nearest: Float32Array;
  farthest: Float32Array;
  /** Brightness as Gaia's G magnitude, in thousandths: 12345 is 12.345. */
  magnitude: Uint16Array;
  /**
   * Color as Gaia's blue minus red magnitude (BP − RP), in thousandths, or
   * NO_COLOR when Gaia didn't measure it. Higher is redder.
   */
  color: Int16Array;
}

export const NO_COLOR = -32768;

/** Anything farther than this many light-years is saved as this far. */
export const FARTHEST_SAVED = 1_000_000;

// Distances are saved in 16 bits on a log scale, so a saved distance is within
// about 0.01% of the real one: to the light-year up to a few thousand
// light-years, and within about 6 light-years at 50,000.
const DISTANCE_STEPS = 65535 / Math.log1p(FARTHEST_SAVED);

/** A distance in light-years as it's saved in stars.bin. */
const savedDistance = (lightYears: number) =>
  Math.round(Math.log1p(Math.min(lightYears, FARTHEST_SAVED)) * DISTANCE_STEPS);

/** A distance saved in stars.bin, in whole light-years. */
const readDistance = (saved: number) =>
  Math.round(Math.expm1(saved / DISTANCE_STEPS));

/**
 * Bumped whenever the file's layout changes, so an old file is refused
 * rather than misread.
 */
const VERSION = 4;

/*
 * stars.bin is little-endian: the version and the number of stars as two
 * 32-bit integers, the photographed star's peak and spread as two 32-bit
 * floats, the photograph's width and height as two 32-bit integers, then
 * each array of Stars in the order listed there, distances as savedDistance
 * gives them. The 32-bit arrays come first so that every
 * array starts on a multiple of its own size, which typed arrays need.
 */
const columns = [
  ["x", Float32Array],
  ["y", Float32Array],
  ["distance", Uint16Array, "distance"],
  ["nearest", Uint16Array, "distance"],
  ["farthest", Uint16Array, "distance"],
  ["magnitude", Uint16Array],
  ["color", Int16Array],
] as const;
type Listed = (typeof columns)[number][0];

/** How many bytes at the start of stars.bin say what the rest holds. */
export const STARS_HEADER_BYTES = 24;

/** The contents of a stars.bin file. */
export function writeStars(stars: Stars): Uint8Array<ArrayBuffer> {
  const size = columns.reduce(
    (total, [, Type]) => total + Type.BYTES_PER_ELEMENT * stars.count,
    STARS_HEADER_BYTES,
  );
  const bytes = new Uint8Array(size);
  const header = new DataView(bytes.buffer);
  header.setUint32(0, VERSION, true);
  header.setUint32(4, stars.count, true);
  header.setFloat32(8, stars.photographed.peak, true);
  header.setFloat32(12, stars.photographed.spread, true);
  header.setUint32(16, stars.placedOn.width, true);
  header.setUint32(20, stars.placedOn.height, true);
  let offset = STARS_HEADER_BYTES;
  for (const [name, Type, kind] of columns) {
    if (stars[name].length !== stars.count) {
      throw new Error(
        `stars.${name} has ${stars[name].length} values, not ${stars.count}`,
      );
    }
    const column = kind
      ? Uint16Array.from(stars[name], savedDistance)
      : stars[name];
    bytes.set(
      new Uint8Array(column.buffer, column.byteOffset, column.byteLength),
      offset,
    );
    offset += Type.BYTES_PER_ELEMENT * stars.count;
  }
  return bytes;
}

/**
 * Reads what the start of a stars.bin file says, which is enough to check
 * the stars were placed on the photograph the entry has now.
 */
export function readStarsHeader(
  buffer: ArrayBuffer,
): Pick<Stars, "count" | "photographed" | "placedOn"> {
  const header = new DataView(buffer);
  const version = header.getUint32(0, true);
  if (version !== VERSION) {
    throw new Error(
      `This stars.bin is version ${version}, but only version ${VERSION} can be read. Run npm run stars again.`,
    );
  }
  return {
    count: header.getUint32(4, true),
    photographed: {
      peak: header.getFloat32(8, true),
      spread: header.getFloat32(12, true),
    },
    placedOn: {
      width: header.getUint32(16, true),
      height: header.getUint32(20, true),
    },
  };
}

/** Reads the contents of a stars.bin file. */
export function readStars(buffer: ArrayBuffer): Stars {
  const { count, photographed, placedOn } = readStarsHeader(buffer);
  // Typed by the list of columns, so returning it as Stars fails to compile
  // if Stars has a column the list leaves out.
  const stars = { count, photographed, placedOn } as Pick<
    Stars,
    "count" | "photographed" | "placedOn"
  > & {
    [Name in Listed]: Stars[Name];
  };
  let offset = STARS_HEADER_BYTES;
  for (const [name, Type, kind] of columns) {
    const saved = new Type(buffer, offset, count);
    Object.assign(stars, {
      [name]: kind ? Float32Array.from(saved, readDistance) : saved,
    });
    offset += Type.BYTES_PER_ELEMENT * count;
  }
  return stars;
}

/**
 * More of Gaia's measurements of a star, and what SIMBAD lists about it, in
 * star-details.json in the same order as stars.bin. What wasn't measured or
 * listed is left out.
 */
export interface StarDetails {
  /** Added when the site compares stars before splitting the details into groups. */
  distinction?: "nearest" | "near" | "bright";
  wikipedia?: string;
  /** The star's number in Gaia's third data release, Gaia DR3. */
  gaia: string;
  /** The star's parallax and its uncertainty, in milliarcseconds. */
  parallax?: number;
  parallaxError?: number;
  /**
   * How well Gaia's measurements of the star's position over time fit a
   * single star moving steadily (its RUWE): about 1 is a good fit, and above
   * 1.4 a poor one, which often means it has a close companion.
   */
  ruwe?: number;
  /** Total proper motion in milliarcseconds per year. */
  properMotion?: number;
  /** Gaia DR4 estimates in units of the Sun's radius, luminosity and mass. */
  solar?: { dr4: string; radius: number; luminosity: number; mass?: number };
  /** The middle 90% of Gaia's G magnitudes, in hundredths of a magnitude. */
  brightnessRange?: number;
  /**
   * The temperature at its surface, in kelvin, from Gaia's general fit of its
   * spectrum, which puts hot stars too cool, and the range it probably lies
   * in, only when that's wider than a fifth of the temperature.
   */
  temperature?: number;
  /** Both fits use null for missing bounds and omit a narrow range. */
  temperatureRange?: [number, number] | null;
  /**
   * The temperature from Gaia's fit with models made for hot stars, which it
   * runs on many O, B and A stars, and its range, again only when that's wider
   * than a fifth of the temperature. Both are left out for a star SIMBAD
   * lists as type A5 or cooler.
   */
  hotStarTemperature?: number;
  hotStarTemperatureRange?: [number, number] | null;
  /**
   * The kind of change in brightness Gaia saw, as Gaia names it, such as
   * "ECL" for an eclipsing pair of stars.
   */
  variable?: string;
  /**
   * The distance comes from the parallax alone, without the star's color
   * and brightness, which Gaia didn't measure well enough to help.
   */
  fromParallaxAlone?: boolean;
  /**
   * The star's main name in SIMBAD, such as "HD 46150", for a star SIMBAD
   * lists. For some stars, that's their Gaia DR3 name.
   */
  simbad?: string;
  /**
   * The name to call the star by when that isn't its main name in SIMBAD:
   * its name in the IAU's catalog of star names, such as "Menkib" for
   * "ksi Per", or else the name its known planets use, such as "KELT-7" for
   * "HD 33643", or else, when its main name is one no one would say aloud,
   * such as "IRAS 06291+0456", the best of its other names in SIMBAD that
   * people can, such as "NGC 2244 131".
   */
  alias?: string;
  /** What kind of object SIMBAD lists it as, by SIMBAD's code, such as "Y*O" for a young star. */
  kind?: string;
  /** Its spectral type in SIMBAD, such as "O5V". */
  spectralType?: string;
  /** How many papers SIMBAD lists that mention it. */
  papers?: number;
  /** The stars that belong with this one in the Washington Double Star Catalog. */
  companions?: Companion[];
  /**
   * Its confirmed planets, with how many days each takes to circle it and its
   * mass in Earths, which some measurements only give the least of.
   */
  planets?: {
    name: string;
    period?: number;
    mass?: number;
    atLeast?: boolean;
  }[];
  /**
   * Signs that a star with no confirmed planet may have one: how many regular
   * dips in its light may each be a planet passing in front of it, and the
   * mass, in Jupiters, of what Gaia sees it wobble around.
   */
  possiblePlanets?: { dips?: number; wobble?: number };
}

/** A star that belongs with another. */
export interface Companion {
  /** The name to call it by, if it has one people would say. */
  name?: string;
  /**
   * Its right ascension and declination, in degrees, for one that's among the
   * image's stars. Gaia sees some companions as one star with the brighter
   * one, and has no distance for some others.
   */
  at?: { ra: number; dec: number };
  redDwarf?: boolean;
}

/**
 * The site serves each image's star details in groups of this many stars,
 * so choosing a star fetches only its group.
 */
export const STARS_PER_GROUP = 1024;
