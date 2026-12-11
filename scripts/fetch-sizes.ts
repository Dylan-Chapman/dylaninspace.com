/**
 * Fetches the size on the sky of an astrophotography image's photographed
 * object from SIMBAD, or, for a cloud of glowing hydrogen SIMBAD lists no
 * size for, from Sharpless's catalog on VizieR, and saves it in the entry's
 * folder as sizes.json. The page turns it into light-years with the entry's
 * `distance`. When SIMBAD gives the object a Sharpless name, it also adds
 * that name to the `names` under the entry's `object`, unless they already
 * include it. Fill in the entry's `simbad` frontmatter first, then
 * run:
 *
 *   npm run sizes -- src/content/images/the-rosette-nebula
 *
 * Pass --refresh to ask the archives again instead of using saved answers.
 */
import fs from "node:fs";
import path from "node:path";
import {
  describeSize,
  sharplessName,
  type CatalogSize,
  type CatalogSizes,
} from "../src/utils/object-size.ts";
import { askArchive, askVizier, SIMBAD } from "./shared/archive.ts";
import { entryFromArguments } from "./shared/entry.ts";
import { fail } from "./shared/fail.ts";
import {
  sharplessNumber,
  sharplessQuery,
  sharplessSize,
  simbadSize,
  simbadSizeQuery,
  type SharplessRow,
  type SimbadSizeRow,
} from "./sizes/catalog-sizes.ts";
import { withSharplessName } from "./sizes/object-names.ts";

const { folder, file, frontmatter, refresh } = entryFromArguments("sizes");
const name: string =
  frontmatter.simbad ??
  fail(
    `${file} needs simbad: with the name SIMBAD knows the photographed object by, such as M 101.`,
  );

const row = await simbadRow(name);
const sharpless = row.sharpless ? sharplessNumber(row.sharpless) : undefined;
const size = simbadSize(row) ?? (await sharplessSizeOf(name, row, sharpless));
const sizes: CatalogSizes = { [name]: size };
const saved = path.join(folder, "sizes.json");
fs.writeFileSync(saved, JSON.stringify(sizes, null, 2) + "\n");

const extent =
  size.minor === undefined
    ? `${size.major}′`
    : `${size.major}′ × ${size.minor}′`;
console.log(
  `Saved the size of ${name} to ${saved}: ${extent}, from ${size.bibcode}.` +
    (frontmatter.distance
      ? ` The page will say: ${describeSize(size, frontmatter.distance)}.`
      : " Give the entry a distance for the page to show it."),
);

if (sharpless !== undefined) addSharplessName(sharpless);

/** SIMBAD's record of the object: its size, if it lists one, and its Sharpless name. */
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
      `SIMBAD lists no size for ${name} (${row.main_id}), and it isn't in the Sharpless catalog either.`,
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

/** Adds the cloud's Sharpless name to the object's names, and says what it did. */
function addSharplessName(number: number) {
  const mdx = fs.readFileSync(file, "utf8");
  const updated = withSharplessName(mdx, number);
  if (updated === undefined) {
    console.log(
      `${file} has no names under object:, so ${sharplessName(number)} wasn't added. Add it there with the object's other names.`,
    );
  } else if (updated !== mdx) {
    fs.writeFileSync(file, updated);
    console.log(
      `Added ${sharplessName(number)} to the object's names in ${file}.`,
    );
  }
}
