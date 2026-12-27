/**
 * Fetches an astrophotography image's stars from Gaia and SIMBAD for its 3D
 * view, their companions from the Washington Double Star Catalog, and their
 * planets from the NASA Exoplanet Archive and Gaia. Saves them in the entry's
 * folder as stars.bin and star-details.json. Also saves the quasars, and the
 * photographed galaxy's own bright stars, that the starless photograph lost
 * with the stars, as distant-lights.json. Fill in the entry's `plate-solve`,
 * `distance` and `depth` frontmatter first, then run:
 *
 *   npm run stars -- src/content/images/the-rosette-nebula
 *
 * Pass --refresh to ask the archives again instead of using saved answers.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { FARTHEST_SAVED, type PlateSolve } from "../src/utils/stars.ts";
import { solveOn } from "../src/utils/measured-pixels.ts";
import { askArchive, GAIA, SIMBAD } from "./shared/archive.ts";
import { wikipediaArticles } from "./shared/wikipedia.ts";
import { addSolarEstimates } from "./stars/solar-estimates.ts";
import { buildStars } from "./stars/build-stars.ts";
import { addCompanions } from "./stars/companions.ts";
import { entryFromArguments } from "./shared/entry.ts";
import { fail } from "./shared/fail.ts";
import { distantLights, distantLightsJson } from "./stars/distant-lights.ts";
import { isLikelyQuasar, isLikelyStar } from "./stars/likely-stars.ts";
import { addPlanets } from "./stars/planets.ts";
import { measurePhotographedStar } from "./stars/photographed-star.ts";
import {
  CHECKED_MAGNITUDES,
  checkPlateSolve,
  CLOSE_PIXELS,
} from "./stars/plate-solve-check.ts";
import {
  aliasQuery,
  DISTANCES,
  HOT_STAR_FIT,
  LIGHT_CURVE,
  lookupQueries,
  QUASAR_CHANCE,
  simbadQuery,
  starQuery,
  VARIABILITY,
  withDistances,
  withLookedUp,
  type AliasRow,
  type Lookup,
  type LookupRow,
  type SimbadRow,
  type StarRow,
} from "./stars/queries.ts";
import { skyPatch } from "./stars/sky-patch.ts";
import { starDetailsJson, starsBin } from "./stars/star-files.ts";
import { cropsWithTrips, starsToSave } from "./stars/stars-to-save.ts";

const {
  folder,
  file: entry,
  frontmatter,
  refresh,
} = entryFromArguments("stars");
const depth = frontmatter.depth;
const distance = frontmatter.object?.distance;
if (!frontmatter["plate-solve"] || !distance || !depth?.starless) {
  fail(
    `${entry} needs a plate-solve, a distance under object:, and depth: with its starless photograph.`,
  );
}
const nebula: number = distance;

// The photograph and the starless one must be the same size, or the stars
// placed on one won't line up with the other.
const photograph = resolve(frontmatter.image);
const { width, height } = await sharp(photograph).metadata();
const starless = await sharp(resolve(depth.starless)).metadata();
if (starless.width !== width || starless.height !== height) {
  fail(
    `The starless photograph is ${starless.width}×${starless.height}, but the photograph is ${width}×${height}.`,
  );
}
// Stars are placed in the file's pixels, which may not be the ones the plate
// solve was measured in.
const solve: PlateSolve = solveOn(frontmatter["plate-solve"], {
  width,
  height,
});

const patch = skyPatch(solve, width, height);
const found = await askArchive<StarRow>(GAIA, starQuery(patch), { refresh });
console.log(`Gaia has ${found.length} stars in this patch of sky.`);
const withDistance = withDistances(
  found,
  await lookUp(DISTANCES, found, "distances"),
);
const likely = withDistance.filter((row) =>
  isLikelyStar(row, { inFrontOfAGalaxy: depth.galaxy === true }),
);
console.log(
  `${withDistance.length} of them have distances. ${withDistance.length - likely.length} of those are left out as probably not stars of our galaxy.`,
);
const classified = withLookedUp(
  likely,
  VARIABILITY,
  await lookUp(VARIABILITY, likely, "variable star classes"),
);
const inFrontOfAGalaxy = depth.galaxy === true;
const maybeQuasars = inFrontOfAGalaxy
  ? classified
  : classified.filter((row) => row.best_class_name === "AGN");
const withChances = withLookedUp(
  classified,
  QUASAR_CHANCE,
  await lookUp(QUASAR_CHANCE, maybeQuasars, "chances of being quasars"),
);
const ours = withChances.filter(
  (row) => !isLikelyQuasar(row, { inFrontOfAGalaxy }),
);
console.log(
  `${classified.length - ours.length} of them are left out as probably quasars${inFrontOfAGalaxy ? ", or stars of the photographed galaxy" : ""}.`,
);
const variables = classified.filter(
  (row) => row.best_class_name && row.best_class_name !== "AGN",
);
const gaia = withLookedUp(
  withLookedUp(
    ours,
    LIGHT_CURVE,
    await lookUp(LIGHT_CURVE, variables, "brightness ranges"),
  ),
  HOT_STAR_FIT,
  await lookUp(HOT_STAR_FIT, likely, "hot-star temperatures"),
);
const simbad = await askArchive<SimbadRow>(SIMBAD, simbadQuery(patch), {
  refresh,
});
const aliases = await askArchive<AliasRow>(SIMBAD, aliasQuery(patch), {
  refresh,
});
const article = await wikipediaArticles(
  simbad.map((row) => row.main_id),
  { refresh, stars: true },
);
const everyStar = buildStars(gaia, simbad, aliases, solve, patch, article);

const check = checkPlateSolve(
  await sharp(photograph)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true }),
  everyStar,
);
console.log(
  `Checked the plate solve: of ${check.looked} stars from magnitude ${CHECKED_MAGNITUDES.brightest} to ${CHECKED_MAGNITUDES.faintest} on the photograph, ` +
    `${check.measured} stand out clearly, and ${check.close} of those are found within ${CLOSE_PIXELS} pixels of where ` +
    `it puts them (half within ${check.median?.toFixed(2)} pixels).`,
);
if (check.measured === 0) {
  fail(
    "None of those stars stand out where the plate solve puts them, so it can't be checked. " +
      "Check that its pixels are counted from the top-left corner, with y increasing downward.",
  );
}
if (check.close < check.measured / 2) {
  fail(
    "Fewer than half of those stars are where the plate solve puts them. Check that its " +
      "pixels are counted from the top-left corner, with y increasing downward.",
  );
}

const rgb = (file: string) =>
  sharp(file)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
const withStars = await rgb(photograph);
const withoutStars = await rgb(resolve(depth.starless));
const measured = measurePhotographedStar(withStars, withoutStars, everyStar);
if (!measured) {
  fail(
    "Too few stars near magnitude 13 stand clear of others on the photograph " +
      "to measure how it shows its stars.",
  );
}
const { photographed, magnitude, clipped } = measured;
console.log(
  `A star of magnitude 13 on the photograph peaks at ${photographed.peak.toFixed(3)} and spreads over ${photographed.spread.toFixed(1)} pixels` +
    (magnitude > 13
      ? `, measured on stars of magnitude ${magnitude}, since brighter stars have white middles on this photograph.`
      : "."),
);
if (clipped) {
  console.warn(
    `Most stars of magnitude ${magnitude} have white middles on this photograph, and too few fainter ones stand clear of others to measure instead, ` +
      "so the 3D view may draw its stars too dim in the middle and too wide.",
  );
}

await addSolarEstimates(
  everyStar.map((star) => star.details),
  patch,
  refresh,
);
const faintest: number | undefined = depth["faintest-star"];
const stars =
  faintest === undefined
    ? everyStar
    : starsToSave(
        everyStar,
        faintest,
        cropsWithTrips(frontmatter, { width, height }),
      );
if (faintest !== undefined) {
  console.log(
    `Left out ${everyStar.length - stars.length} stars fainter than magnitude ${faintest}.`,
  );
}

// Planets can change what a star is called, and companions are named after it.
await addPlanets(stars, solve, patch, refresh);
await addCompanions(stars, solve, patch, refresh);

const tooFar = stars.filter((star) => star.farthest >= FARTHEST_SAVED).length;
if (tooFar) {
  console.warn(
    `${tooFar} stars may be farther than ${FARTHEST_SAVED.toLocaleString("en-US")} light-years, ` +
      "and are saved as at most that far.",
  );
}
const file = starsBin(stars, photographed, { width, height });
const saved = path.join(folder, "stars.bin");
fs.writeFileSync(saved, file);
fs.writeFileSync(
  path.join(folder, "star-details.json"),
  starDetailsJson(stars),
);

// The sources already left out as unlikely stars weren't looked up in Gaia's
// other tables, but SIMBAD may still know one as a quasar.
const lookedUp = new Set(withChances.map((row) => row.source_id));
const notLookedUp = withLookedUp(
  withLookedUp(
    found.filter((row) => !lookedUp.has(row.source_id)),
    VARIABILITY,
    [],
  ),
  QUASAR_CHANCE,
  [],
);
const lights = distantLights(
  [...withChances, ...notLookedUp],
  simbad,
  solve,
  withStars,
  withoutStars,
  { inFrontOfAGalaxy },
);
const lightsFile = path.join(folder, "distant-lights.json");
if (lights.length) {
  fs.writeFileSync(lightsFile, distantLightsJson(lights));
  console.log(
    `Saved ${lights.length} points of light that the starless photograph is missing to ${lightsFile}: quasars, other bright centers of galaxies${inFrontOfAGalaxy ? ", and stars of the photographed galaxy" : ""}.`,
  );
} else fs.rmSync(lightsFile, { force: true });

const count = stars.length;
const listed = stars.filter((star) => star.details.simbad).length;
const renamed = stars.filter((star) => star.details.alias).length;
const paired = stars.filter((star) => star.details.companions).length;
const withPlanets = stars.filter((star) => star.details.planets).length;
const maybePlanets = stars.filter(
  (star) => star.details.possiblePlanets,
).length;
const inFront = stars.filter((star) => star.distance < nebula).length;
console.log(
  `Saved ${count} stars to ${saved} (${(file.byteLength / 1e6).toFixed(1)} MB): ` +
    `${inFront} in front of the photographed object at ${nebula.toLocaleString("en-US")} light-years ` +
    `and ${count - inFront} behind it. SIMBAD lists ${listed} of them. ` +
    `The panel calls ${renamed} of those by a name other than their main one: their IAU name, or another of their names when no one would say their main one. ` +
    `${paired} of them have a companion in the Washington Double Star Catalog. ` +
    `${withPlanets} have a known planet, and ${maybePlanets} may have one.`,
);

/** Looks the stars up in one of Gaia's tables, a batch at a time. */
async function lookUp<Of extends Lookup>(
  lookup: Of,
  stars: { source_id: string }[],
  what: string,
): Promise<LookupRow<Of>[]> {
  const queries = lookupQueries(
    lookup,
    stars.map((star) => star.source_id),
  );
  console.log(`Asking for their ${what} in ${queries.length} batches.`);
  const rows: LookupRow<Of>[] = [];
  for (const query of queries) {
    rows.push(...(await askArchive<LookupRow<Of>>(GAIA, query, { refresh })));
  }
  return rows;
}

/** A path in the frontmatter, which is relative to the entry's folder. */
function resolve(file: string): string {
  return file.startsWith("@/")
    ? path.join("src", file.slice(2))
    : path.join(folder, file);
}
