/** Finding the points of light far beyond our galaxy that the starless photograph lost with the stars. */
import { galaxyClassification } from "../../src/utils/stellar-distance.ts";
import {
  skyToPixel,
  type DistantLight,
  type PlateSolve,
} from "../../src/utils/stars.ts";
import { dotRadius } from "../shared/dot-radius.ts";
import { isLikelyQuasar } from "./likely-stars.ts";
import type { RgbImage } from "./photographed-star.ts";
import type { GaiaRow, SimbadRow } from "./queries.ts";

// Less light than this, out of 255, is too faint to miss.
const LEAST_LOST = 20;

type DistantRow = Parameters<typeof isLikelyQuasar>[0] &
  Pick<GaiaRow, "source_id" | "ra" | "dec" | "phot_g_mean_mag" | "bp_rp">;

/**
 * The quasars and other bright centers of galaxies among Gaia's sources, by
 * its own measurements or by SIMBAD's kind for them, whose light is on the
 * photograph but not on the starless one. In front of another galaxy, they
 * include that galaxy's own bright stars, which Gaia's measurements can't
 * tell from quasars. None of them is saved as a star.
 */
export function distantLights(
  gaia: DistantRow[],
  simbad: SimbadRow[],
  solve: PlateSolve,
  photograph: RgbImage,
  starless: RgbImage,
  { inFrontOfAGalaxy }: { inFrontOfAGalaxy: boolean },
): DistantLight[] {
  const kinds = new Map(simbad.map((row) => [row.id, row.otype]));
  const radius = dotRadius(solve);
  return gaia.flatMap((row) => {
    if (row.phot_g_mean_mag == null) return [];
    const kind = kinds.get(`Gaia DR3 ${row.source_id}`);
    if (!isLikelyQuasar(row, { inFrontOfAGalaxy }) && !isNucleus(row, kind))
      return [];
    const [x, y] = skyToPixel(solve, row.ra, row.dec);
    if (lightLost(photograph, starless, x, y, radius) < LEAST_LOST) return [];
    return [
      {
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        magnitude: Number(row.phot_g_mean_mag.toFixed(2)),
        ...(row.bp_rp != null && { color: Number(row.bp_rp.toFixed(2)) }),
      },
    ];
  });
}

function isNucleus(row: DistantRow, kind: string | null | undefined) {
  const classified = galaxyClassification({
    gaia: row.source_id,
    kind: kind ?? undefined,
    parallax: row.parallax ?? undefined,
    parallaxError: row.parallax_error ?? undefined,
  });
  return classified?.status === "confirmed" && classified.nucleus;
}

/** The most light the starless photograph lost from any pixel within `radius` of `x`, `y`, out of 255. */
function lightLost(
  photograph: RgbImage,
  starless: RgbImage,
  x: number,
  y: number,
  radius: number,
) {
  const { width, height } = photograph.info;
  const lightAt = ({ data }: RgbImage, pixel: number) =>
    (data[pixel * 3] + data[pixel * 3 + 1] + data[pixel * 3 + 2]) / 3;
  let most = 0;
  for (let row = Math.floor(y - radius); row <= y + radius; row++) {
    for (let col = Math.floor(x - radius); col <= x + radius; col++) {
      if (row < 0 || row >= height || col < 0 || col >= width) continue;
      if (Math.hypot(col + 0.5 - x, row + 0.5 - y) > radius) continue;
      const pixel = row * width + col;
      most = Math.max(
        most,
        lightAt(photograph, pixel) - lightAt(starless, pixel),
      );
    }
  }
  return most;
}

// One light to a line, so a diff of two fetches shows which lights changed.
export const distantLightsJson = (lights: DistantLight[]) =>
  `[\n${lights.map((light) => JSON.stringify(light)).join(",\n")}\n]\n`;
