/** Match Gaia releases and keep stellar estimates they agree on. */
import type { StarDetails } from "../../src/utils/stars.ts";
import {
  fitsPoorly,
  MEASURED_WELL,
  parallaxStrength,
} from "../../src/utils/stellar-distance.ts";
import { askArchive, GAIA } from "../shared/archive.ts";
import type { SkyPatch } from "./sky-patch.ts";
import { starHorseEstimates, type StarHorseEstimate } from "./starhorse.ts";

type Match = { source_id: string; dr3_source_id: string };
type Model = {
  source_id: string;
  flags_flame: string | null;
  radius_flame: number | null;
  radius_flame_lower: number | null;
  radius_flame_upper: number | null;
  lum_flame: number | null;
  lum_flame_lower: number | null;
  lum_flame_upper: number | null;
  mass_flame: number | null;
  mass_flame_lower: number | null;
  mass_flame_upper: number | null;
  radius_gspphot: number | null;
  teff_gspphot: number | null;
};

const columns = `source_id, flags_flame, teff_gspphot, radius_gspphot,
 radius_flame, radius_flame_lower, radius_flame_upper,
 lum_flame, lum_flame_lower, lum_flame_upper,
 mass_flame, mass_flame_lower, mass_flame_upper`;

// Gaia numbers in the same small patch of sky share their high bits.
// Asking about whole patches includes nearby competing matches and avoids
// joining three large tables in the archive's one-minute time limit.
export function sourceRanges(ids: string[], column = "source_id") {
  const patches = new Set(ids.map((id) => BigInt(id) >> 43n));
  const intervals: { first: bigint; last: bigint }[] = [];
  for (const patch of [...patches].sort((a, b) => Number(a - b))) {
    const first = patch << 43n;
    const last = ((patch + 1n) << 43n) - 1n;
    const previous = intervals.at(-1);
    if (previous && previous.last + 1n === first) previous.last = last;
    else intervals.push({ first, last });
  }
  return intervals
    .map(({ first, last }) => `${column} BETWEEN ${first} AND ${last}`)
    .join(" OR ");
}

export async function addSolarEstimates(
  stars: StarDetails[],
  patch: SkyPatch,
  refresh: boolean,
) {
  const candidates = stars.filter(canCompare);
  if (!candidates.length) return;
  const ids = candidates.map((s) => s.gaia);
  const matches = await askArchive<Match>(
    GAIA,
    `SELECT source_id, dr3_source_id
FROM gaiadr4.dr3_neighbourhood
WHERE probable_match = 'true' AND (${sourceRanges(ids, "dr3_source_id")})`,
    { refresh },
  );
  const byDr3 = uniqueMatches(matches);
  const dr4 = ids.flatMap((id) => byDr3.get(id) ?? []);
  if (!dr4.length) return;
  async function models(table: string, numbers: string[]) {
    const rows = await askArchive<Model>(
      GAIA,
      `SELECT ${columns}
FROM ${table}
WHERE radius_flame IS NOT NULL AND (${sourceRanges(numbers)})`,
      { refresh },
    );
    return new Map(rows.map((row) => [row.source_id, row]));
  }
  const earlier = await models("gaiadr3.astrophysical_parameters", ids);
  const latest = await models("gaiadr4.ap_xp", dr4);
  const checks = await starHorseEstimates(patch, refresh);
  for (const star of candidates) {
    const id = byDr3.get(star.gaia);
    if (id)
      star.solar = solarEstimate(
        star,
        earlier.get(star.gaia),
        latest.get(id),
        checks.get(star.gaia),
      );
  }
}

export function uniqueMatches(matches: Match[]) {
  const byDr3 = Map.groupBy(matches, (row) => row.dr3_source_id);
  const byDr4 = Map.groupBy(matches, (row) => row.source_id);
  const unique = new Map<string, string>();
  for (const [id, rows] of byDr3) {
    const next = rows[0].source_id;
    if (rows.length === 1 && byDr4.get(next)?.length === 1)
      unique.set(id, next);
  }
  return unique;
}

function canCompare(star: StarDetails) {
  return (
    star.ruwe != null &&
    !fitsPoorly(star) &&
    parallaxStrength(star) >= MEASURED_WELL &&
    !star.variable &&
    !star.hotStarTemperature &&
    !!star.temperature &&
    !/^[OBA]/.test(star.spectralType ?? "") &&
    (!star.kind || star.kind === "*" || star.kind === "PM*")
  );
}

function narrow(
  model: Model,
  key: "radius_flame" | "lum_flame" | "mass_flame",
  fraction: number,
) {
  const value = model[key];
  const low = model[`${key}_lower`];
  const high = model[`${key}_upper`];
  return (
    value != null &&
    value > 0 &&
    low != null &&
    high != null &&
    low <= value &&
    value <= high &&
    low >= value * (1 - fraction) &&
    high <= value * (1 + fraction)
  );
}

function agree(a: number | null, b: number | null, ratio: number) {
  return (
    a != null &&
    b != null &&
    Math.min(a, b) > 0 &&
    Math.max(a, b) <= ratio * Math.min(a, b)
  );
}

export function solarEstimate(
  star: StarDetails,
  old: Model | undefined,
  current: Model | undefined,
  check?: StarHorseEstimate,
): StarDetails["solar"] {
  if (!old || !current || !canCompare(star)) return;
  // DR3 uses the parallax directly. In DR4, reject poor input data and
  // suspect temperatures. The third digit can warn about formal errors,
  // so check the estimates across releases as well as their bounds.
  if (
    !/^[012]0$/.test(old.flags_flame ?? "") ||
    !/^[012]0[0-3][01]$/.test(current.flags_flame ?? "")
  )
    return;
  const {
    teff_gspphot: temperature,
    radius_flame: radius,
    lum_flame: luminosity,
    mass_flame: mass,
  } = current;
  if (
    !temperature ||
    temperature < 4000 ||
    temperature > 7000 ||
    !star.temperature ||
    Math.abs(temperature / star.temperature - 1) >= 0.1
  )
    return;
  if (
    !radius ||
    !luminosity ||
    ![old, current].every(
      (m) => narrow(m, "radius_flame", 0.15) && narrow(m, "lum_flame", 0.3),
    ) ||
    !agree(radius, old.radius_flame, 1.2) ||
    !agree(luminosity, old.lum_flame, 1.3)
  )
    return;
  const supportedByStarHorse =
    check &&
    agree(radius, check.radius, 1.2) &&
    agree(luminosity, check.luminosity, 1.3);
  if (
    !agree(radius, old.radius_gspphot, 1.2) &&
    !(supportedByStarHorse && agree(radius, current.radius_gspphot, 1.2))
  )
    return;

  const massAgreesWithDr3 =
    old.flags_flame === "00" &&
    narrow(old, "mass_flame", 0.15) &&
    agree(mass, old.mass_flame, 1.1);
  // Only fill a missing mass for a star with high surface gravity.
  // Giants can have very different masses at the same luminosity.
  const massAgreesWithStarHorse =
    old.flags_flame === "20" &&
    old.mass_flame == null &&
    supportedByStarHorse &&
    check.gravity >= 4 &&
    agree(mass, check.mass, 1.1);
  const reliableMass =
    narrow(current, "mass_flame", 0.15) &&
    ((massAgreesWithDr3 && (!check || agree(mass, check.mass, 1.2))) ||
      massAgreesWithStarHorse);
  return {
    dr4: current.source_id,
    radius: Number(radius.toPrecision(3)),
    luminosity: Number(luminosity.toPrecision(3)),
    mass: reliableMass && mass ? Number(mass.toPrecision(2)) : undefined,
  };
}
