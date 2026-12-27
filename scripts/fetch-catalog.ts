/**
 * Fetches what catalogs say about the objects in an astrophotography image
 * and saves it in the entry's folder as catalog.json: the photographed
 * object's, and those of the other objects listed under `others`. For each,
 * that's its size on the sky from SIMBAD, or, for a cloud of glowing
 * hydrogen SIMBAD lists no size for, from Sharpless's catalog on VizieR, its
 * Sharpless name when it has one, where it is on the sky, and the middle of
 * the distances SIMBAD lists for it. The page turns the size into light-years
 * with the entry's `distance`, adds the Sharpless name to the names under its
 * title, and says where the other objects are on the photograph. Fill in the
 * entry's `simbad` frontmatter first, then run:
 *
 *   npm run catalog -- src/content/images/the-rosette-nebula
 *
 * The file is written again from the entry's list each time, so an object
 * taken off the list leaves it too. With a plate solve, the script also lists
 * the other objects in the photograph the entry could add, and saves the
 * galaxies and quasars far behind the photographed object that show in it as
 * behind.json, which the viewer marks. SIMBAD lists no size for many of the
 * galaxies, so their sizes come from the Sloan Digital Sky Survey on VizieR.
 * The Million Quasars catalog on VizieR says which are quasars, and Gaia
 * whether any of those is a star instead.
 *
 * Pass --refresh to ask the archives again instead of using saved answers.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  describeExtent,
  describeSize,
  sharplessName,
  type Catalog,
  type CatalogObject,
  type CatalogSize,
} from "../src/utils/object-size.ts";
import { formatYears } from "../src/utils/galaxies-behind.ts";
import { placeOnPhotograph } from "../src/utils/other-objects.ts";
import { degreesPerPixel, type PlateSolve } from "../src/utils/stars.ts";
import { solveOn, type MeasuredSolve } from "../src/utils/measured-pixels.ts";
import {
  middleDistance,
  distancesQuery,
  type DistanceRow,
} from "./catalog/distances.ts";
import {
  behindQuery,
  galaxiesBehind,
  sdssQuery,
  sizedFromSdss,
  type BehindRow,
  type FoundBehind,
  type InFront,
  type SdssRow,
} from "./catalog/behind.ts";
import { fieldQuery, suggestions, type FieldRow } from "./catalog/field.ts";
import {
  milliquasQuery,
  quasarLightQuery,
  quasarRows,
  quasarsBehind,
  type FoundQuasar,
  type MilliquasRow,
  type QuasarLightRow,
} from "./catalog/quasars.ts";
import {
  DOT_SHOWS,
  dotAboveSky,
  SHOWS,
  standsOut,
  type Gray,
} from "./catalog/stands-out.ts";
import {
  placeOnTheSky,
  sharplessNumber,
  simbadSharplessName,
  sharplessQuery,
  sharplessSize,
  simbadSize,
  simbadSizeQuery,
  type SharplessRow,
  type SimbadSizeRow,
} from "./catalog/sizes.ts";
import { askArchive, askVizier, GAIA, SIMBAD } from "./shared/archive.ts";
import { dotRadius } from "./shared/dot-radius.ts";
import { entryFromArguments } from "./shared/entry.ts";
import { wikipediaArticles } from "./shared/wikipedia.ts";
import { fail } from "./shared/fail.ts";

const { folder, file, frontmatter, refresh } = entryFromArguments("catalog");
const main: string =
  frontmatter.object?.simbad ??
  fail(
    `${file} needs simbad: under object:, with the name SIMBAD knows the photographed object by, such as M 101.`,
  );
/** The Sharpless number the entry gives each object, by its SIMBAD name. */
const sharplessGiven = new Map<string, number>(
  [frontmatter.object, ...(frontmatter.object?.others ?? [])]
    .filter((object) => object?.simbad && object.sharpless)
    .map((object) => [object.simbad, object.sharpless]),
);
const others: string[] = (frontmatter.object?.others ?? []).map(
  (other: { simbad?: string }) =>
    other.simbad ??
    fail(
      `Each of the others under object: in ${file} needs simbad:, with the name SIMBAD knows it by, such as NGC 5474.`,
    ),
);
const listed = [main, ...others];
const repeated = listed.find((name, i) => listed.indexOf(name) !== i);
if (repeated) fail(`${file} lists ${repeated} more than once.`);

const catalog: Catalog = {};
const mainIds: string[] = [];
for (const name of listed) {
  const row = await simbadRow(name);
  mainIds.push(row.main_id);
  catalog[name] = await catalogObject(name, row);
}
const photograph = await photographOf();
const behind = photograph ? await objectsBehindShown(photograph) : [];
const article = await wikipediaArticles(
  [...listed, ...mainIds, ...behind.map((object) => object.simbad)],
  { refresh },
);
for (const [i, name] of listed.entries())
  catalog[name].wikipedia = article(name, mainIds[i]);
for (const object of behind) object.wikipedia = article(object.simbad);

const saved = path.join(folder, "catalog.json");
fs.writeFileSync(saved, JSON.stringify(catalog, null, 2) + "\n");

const distance = frontmatter.object?.distance;
console.log(
  `Saved the size of ${main} to ${saved}: ${describeExtent(catalog[main])}, from ${catalog[main].bibcode}.` +
    (distance
      ? ` The page will say: ${describeSize(catalog[main], distance)}.`
      : " Give the object a distance for the page to show it."),
);
for (const name of others) {
  const object = catalog[name];
  console.log(
    `Saved ${name}: ${describeExtent(object)}` +
      (object.distance
        ? `, ${object.distance.lightYears.toLocaleString("en-US")} light-years away by the middle of ${object.distance.measurements} distances in SIMBAD.`
        : ", with no distance in SIMBAD."),
  );
}
if (photograph) {
  await suggestOthers(photograph);
  saveBehind(behind);
}

/**
 * Everything catalog.json holds about one object. SIMBAD keeps some clouds
 * apart from their Sharpless records, so the entry can give the number.
 */
async function catalogObject(
  name: string,
  row: SimbadSizeRow,
): Promise<CatalogObject> {
  const sharpless =
    sharplessGiven.get(name) ??
    (row.sharpless ? sharplessNumber(row.sharpless) : undefined);
  const size = simbadSize(row) ?? (await sharplessSizeOf(name, row, sharpless));
  const distance = middleDistance(
    await askArchive<DistanceRow>(SIMBAD, distancesQuery(row.main_id), {
      refresh,
    }),
  );
  return { ...size, ...placeOnTheSky(row), ...(distance && { distance }) };
}

/** SIMBAD's record of an object: where it is, its size, if it lists one, and its Sharpless name. */
async function simbadRow(name: string): Promise<SimbadSizeRow> {
  const rows = await askArchive<SimbadSizeRow>(SIMBAD, simbadSizeQuery(name), {
    refresh,
  });
  const [row] = rows;
  if (!row) {
    fail(
      `SIMBAD doesn't know ${name}. Give the name as SIMBAD's page for the object lists it, such as M 101 or NAME Rosette Nebula.`,
    );
  }
  if (rows.some((other) => other.main_id !== row.main_id)) {
    fail(
      `SIMBAD knows more than one object as ${name}: ${[...new Set(rows.map((other) => other.main_id))].join(", ")}. Give one of those names instead.`,
    );
  }
  return row;
}

/** The cloud's size from the Sharpless catalog, for an object SIMBAD lists no size for. */
async function sharplessSizeOf(
  name: string,
  row: SimbadSizeRow,
  number: number | undefined,
): Promise<CatalogSize> {
  if (number === undefined) {
    fail(
      `SIMBAD lists no size for ${name} (${row.main_id}), and no Sharpless record for it. If it's a cloud in the Sharpless catalog, give its number beside its simbad: name, such as sharpless: 275.`,
    );
  }
  console.log(
    `SIMBAD lists no size for ${name}, so asking the Sharpless catalog for ${sharplessName(number)}.`,
  );
  const [cloud] = await askVizier<SharplessRow>(sharplessQuery(number), {
    refresh,
  });
  return (
    (cloud && sharplessSize(cloud)) ??
    fail(`The Sharpless catalog gives no size for ${sharplessName(number)}.`)
  );
}

interface Photograph {
  file: string;
  solve: PlateSolve;
  width: number;
  height: number;
}

/** The entry's photograph and its plate solve, if it has both. */
async function photographOf(): Promise<Photograph | undefined> {
  const solve: MeasuredSolve | undefined = frontmatter["plate-solve"];
  if (!solve || !frontmatter.image) return undefined;
  const file = path.join(folder, frontmatter.image);
  const { width, height } = await sharp(file).metadata();
  return { file, solve: solveOn(solve, { width, height }), width, height };
}

/** Lists the objects SIMBAD has in the photograph that the entry doesn't list yet. */
async function suggestOthers({ solve, width, height }: Photograph) {
  const rows = await askArchive<FieldRow>(
    SIMBAD,
    fieldQuery(solve, width, height),
    { refresh },
  );
  // A cloud the entry gives by its Sharpless number is already listed, even
  // when SIMBAD keeps it in a record of its own.
  const listed = [
    ...mainIds,
    ...[...sharplessGiven.values()].map(simbadSharplessName),
  ];
  const found = suggestions(rows, solve, width, height, listed);
  if (!found.length) return;
  console.log(
    "\nSIMBAD also lists these in the photograph, which you could add under others:",
  );
  for (const { name, size, x, y } of found) {
    console.log(
      `  ${name}, ${size.toFixed(1)}′, ${placeOnPhotograph(x, y, width, height)}`,
    );
  }
}

type ShownQuasar = Omit<FoundQuasar, "magnitude">;

/** The galaxies, then the quasars, far behind the photographed object that show in the photograph. */
async function objectsBehindShown(
  photograph: Photograph,
): Promise<(FoundBehind | ShownQuasar)[]> {
  const { file, solve, width, height } = photograph;
  const distance =
    frontmatter.object?.distance ?? catalog[main].distance?.lightYears;
  if (!distance) return [];
  const rows = await askArchive<BehindRow>(
    SIMBAD,
    behindQuery(solve, width, height),
    { refresh },
  );
  if (!rows.length) return [];
  const { data, info } = await sharp(file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const gray = { data, width: info.width, height: info.height };
  const inFront = { listed: mainIds, distance };
  const galaxies = await galaxiesShown(rows, inFront, photograph, gray);
  // One whose galaxy shows around it is already marked as a galaxy.
  const others = rows.filter((row) =>
    galaxies.every((galaxy) => galaxy.simbad !== row.main_id),
  );
  return [
    ...galaxies,
    ...(await quasarsShown(others, inFront, photograph, gray)),
  ];
}

/** The galaxies in SIMBAD's `rows` that show in the photograph, sized from SDSS where SIMBAD lists no size. */
async function galaxiesShown(
  rows: BehindRow[],
  inFront: InFront,
  { solve, width, height }: Photograph,
  gray: Gray,
): Promise<FoundBehind[]> {
  const sdss = rows.some((row) => row.galdim_majaxis === null)
    ? await askVizier<SdssRow>(sdssQuery(solve, width, height), { refresh })
    : [];
  const found = galaxiesBehind(
    sizedFromSdss(rows, sdss),
    solve,
    width,
    height,
    inFront,
  );
  if (!found.length) return [];
  const arcsecondsPerPixel = degreesPerPixel(solve) * 3600;
  // The middle half of the galaxy's extent, where most of its light is.
  const radiusOf = (size: number) =>
    Math.max(1.5, (size * 60) / arcsecondsPerPixel / 4);
  const showing = found.filter(
    (galaxy) =>
      standsOut(gray, galaxy.x, galaxy.y, radiusOf(galaxy.major)) >= SHOWS,
  );
  console.log(
    `\nSIMBAD lists ${found.length} galaxies far behind ${main} in the photograph, and ${showing.length} of them show in it:`,
  );
  for (const galaxy of showing) {
    console.log(
      `  ${galaxy.name}, ${galaxy.major.toFixed(2)}′, seen as it was ${formatYears(galaxy.lightTravelYears)} ago, ${placeOnPhotograph(galaxy.x, galaxy.y, width, height)}`,
    );
  }
  return showing;
}

/** The quasars in SIMBAD's `rows` whose points of light show in the photograph. */
async function quasarsShown(
  rows: BehindRow[],
  inFront: InFront,
  { solve, width, height }: Photograph,
  gray: Gray,
): Promise<ShownQuasar[]> {
  const milliquas = await askVizier<MilliquasRow>(
    milliquasQuery(solve, width, height),
    { refresh },
  );
  const quasars = quasarRows(rows, milliquas);
  const query = quasarLightQuery(quasars);
  if (!query) return [];
  const light = await askArchive<QuasarLightRow>(GAIA, query, { refresh });
  const found = quasarsBehind(quasars, light, solve, width, height, inFront);
  const radius = dotRadius(solve);
  const showing = found.filter(
    ({ x, y }) => dotAboveSky(gray, x, y, radius) >= DOT_SHOWS,
  );
  console.log(
    `\nGaia measured ${found.length} quasars far behind ${main} in the photograph, and ${showing.length} of them show in it:`,
  );
  for (const { name, magnitude, lightTravelYears, x, y } of showing) {
    console.log(
      `  ${name}, magnitude ${magnitude.toFixed(1)}, seen as it was ${formatYears(lightTravelYears)} ago, ${placeOnPhotograph(x, y, width, height)}`,
    );
  }
  return showing.map(({ magnitude: _, ...quasar }) => quasar);
}

/**
 * Saves the galaxies and quasars behind as behind.json, or removes the file
 * when none show. Those hidden in the viewer stay hidden, since labels.json
 * lists them.
 */
function saveBehind(objects: (FoundBehind | ShownQuasar)[]) {
  const file = path.join(folder, "behind.json");
  if (!objects.length) {
    fs.rmSync(file, { force: true });
    return;
  }
  const saved = objects.map(({ x: _x, y: _y, ...object }) => object);
  fs.writeFileSync(file, JSON.stringify(saved, null, 2) + "\n");
  console.log(
    `Saved them to ${file}, for the viewer to mark.` +
      " In the dev server, choose one in the viewer to hide it.",
  );
}
