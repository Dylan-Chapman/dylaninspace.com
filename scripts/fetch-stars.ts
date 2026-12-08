/**
 * Fetches the stars in an astrophotography image from the Gaia catalog and
 * saves them as stars.bin in the entry's folder, for the image's 3D view,
 * with more of Gaia's measurements of each star in star-details.json, for the
 * panel that describes a star the reader chooses.
 * Fill in the entry's `depth` frontmatter first (its distance, starless
 * photograph and plate solve), then run it with the entry's folder:
 *
 *   npm run stars -- src/content/images/the-rosette-nebula
 *
 * It asks the ESA Gaia Archive for every star inside the photograph, and a
 * little way past its edges, with the distance Bailer-Jones et al. (2021)
 * worked out for each from its parallax and colors. Then it asks SIMBAD which
 * of those stars it lists, and saves their names, kinds and spectral types
 * from there too. The queries name only the patch of sky. The answers are
 * saved in node_modules/.cache/stars/, so running it again for the same patch
 * of sky doesn't ask again; pass --refresh to ask anyway.
 *
 * Before saving, it checks that the plate solve is right by looking for each
 * moderately bright star on the photograph, and stops if too few are there.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { parse } from "yaml";
import type { PlateSolve } from "../src/utils/stars.ts";
import { askArchive, GAIA, SIMBAD } from "./stars/archive.ts";
import { buildStars } from "./stars/build-stars.ts";
import { fail } from "./stars/fail.ts";
import { checkPlateSolve } from "./stars/plate-solve-check.ts";
import {
  gaiaQuery,
  simbadQuery,
  type GaiaRow,
  type SimbadRow,
} from "./stars/queries.ts";
import { skyPatch } from "./stars/sky-patch.ts";
import {
  FURTHEST,
  savedLightYears,
  starDetailsJson,
  starsBin,
} from "./stars/star-files.ts";

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const folder =
  args.find((arg) => !arg.startsWith("--")) ??
  fail(
    "Give the entry's folder, such as npm run stars -- src/content/images/the-rosette-nebula",
  );

const entry = path.join(folder, "index.mdx");
const frontmatter = parse(
  fs.readFileSync(entry, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ??
    "",
);
const depth = frontmatter?.depth;
if (!depth?.["plate-solve"] || !depth.starless || !depth.distance) {
  fail(
    `${entry} needs depth: with its distance, starless photograph and plate-solve.`,
  );
}
const solve: PlateSolve = depth["plate-solve"];
const nebula: number = depth.distance;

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

const patch = skyPatch(solve, width, height);
const gaia = await askArchive<GaiaRow>(GAIA, gaiaQuery(patch), { refresh });
console.log(
  `Gaia has ${gaia.length} stars with distances in this patch of sky.`,
);
const simbad = await askArchive<SimbadRow>(SIMBAD, simbadQuery(patch), {
  refresh,
});
const stars = buildStars(gaia, simbad, solve, patch);

const check = checkPlateSolve(
  await sharp(photograph)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true }),
  stars,
);
console.log(
  `Checked the plate solve: of ${check.looked} stars from magnitude 11 to 13.5 on the photograph, ` +
    `${check.measured} stand out clearly, and ${check.close} of those are found within 2 pixels of where ` +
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

const tooFar = stars.filter(
  (star) => savedLightYears(star.farthest) === FURTHEST,
).length;
if (tooFar) {
  console.warn(
    `${tooFar} stars may be further than ${FURTHEST.toLocaleString("en-US")} light-years, ` +
      "and are saved as at most that far.",
  );
}
const file = starsBin(stars);
const saved = path.join(folder, "stars.bin");
fs.writeFileSync(saved, file);
fs.writeFileSync(
  path.join(folder, "star-details.json"),
  starDetailsJson(stars),
);

const count = stars.length;
const named = stars.filter((star) => star.details.simbad).length;
const inFront = stars.filter((star) => star.distance < nebula).length;
console.log(
  `Saved ${count} stars to ${saved} (${(file.byteLength / 1e6).toFixed(1)} MB): ` +
    `${inFront} in front of the photographed object at ${nebula.toLocaleString("en-US")} light-years ` +
    `and ${count - inFront} behind it. SIMBAD lists ${named} of them.`,
);

/** A path in the frontmatter, which is relative to the entry's folder. */
function resolve(file: string): string {
  return file.startsWith("@/")
    ? path.join("src", file.slice(2))
    : path.join(folder, file);
}
