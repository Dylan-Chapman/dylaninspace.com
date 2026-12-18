/** Check Gaia estimates against the StarHorse fit to several surveys. */
import { askVizier } from "../shared/archive.ts";
import type { SkyPatch } from "./sky-patch.ts";

type Row = {
  Source: string;
  FlagOut: number | null;
  fidelity: number | null;
  mass16: number | null;
  mass50: number | null;
  mass84: number | null;
  teff16: number | null;
  teff50: number | null;
  teff84: number | null;
  logg16: number | null;
  logg50: number | null;
  logg84: number | null;
};

export function starHorseQuery({
  centerRa,
  centerDec,
  radius,
}: Pick<SkyPatch, "centerRa" | "centerDec" | "radius">) {
  return [
    "-source=I/354/starhorse2021",
    `-c=${centerRa.toFixed(6)}%20${centerDec < 0 ? "" : "%2B"}${centerDec.toFixed(6)}`,
    `-c.rd=${(radius + 0.001).toFixed(6)}`,
    "-out=Source,mass16,mass50,mass84,fidelity,FlagOut,teff16,teff50,teff84,logg16,logg50,logg84",
    "-out.max=unlimited",
  ].join("&");
}

export async function starHorseEstimates(patch: SkyPatch, refresh: boolean) {
  const rows = await askVizier<Row>(starHorseQuery(patch), { refresh });
  return new Map(rows.map((row) => [row.Source, starHorseEstimate(row)]));
}

function bounded(
  low: number | null,
  center: number,
  high: number | null,
  margin: number,
) {
  return (
    low != null &&
    high != null &&
    low <= center &&
    center <= high &&
    low >= center - margin &&
    high <= center + margin
  );
}

// StarHorse gives log10 of surface gravity in centimeters per second squared.
const SOLAR_LOG_G = 4.438;
const SOLAR_TEMPERATURE = 5772;

export type StarHorseEstimate = {
  radius: number;
  luminosity: number;
  mass: number;
  gravity: number;
};

export function starHorseEstimate(row: Row): StarHorseEstimate | undefined {
  const { mass50: mass, teff50: temperature, logg50: gravity } = row;
  if (
    row.FlagOut !== 0 ||
    row.fidelity == null ||
    row.fidelity <= 0.9 ||
    mass == null ||
    mass <= 0 ||
    temperature == null ||
    temperature <= 0 ||
    gravity == null ||
    !bounded(row.mass16, mass, row.mass84, 0.2 * mass) ||
    !bounded(row.teff16, temperature, row.teff84, 0.1 * temperature) ||
    !bounded(row.logg16, gravity, row.logg84, 0.2)
  )
    return;

  // Surface gravity scales with mass divided by radius squared. Combining
  // separate medians gives only a rough check on the Gaia estimates.
  const area = mass * 10 ** (SOLAR_LOG_G - gravity);
  return {
    radius: Math.sqrt(area),
    luminosity: area * (temperature / SOLAR_TEMPERATURE) ** 4,
    mass,
    gravity,
  };
}
