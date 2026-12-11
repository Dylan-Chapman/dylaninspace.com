/**
 * Fetches what catalogs say about an astrophotography image's photographed
 * object and saves it in the entry's folder as catalog.json: its size on the
 * sky from SIMBAD, or, for a cloud of glowing hydrogen SIMBAD lists no size
 * for, from Sharpless's catalog on VizieR, and its Sharpless name when it has
 * one. The page turns the size into light-years with the entry's `distance`,
 * and adds the Sharpless name to the names under its title. Fill in the
 * entry's `simbad` frontmatter first, then run:
 *
 *   npm run catalog -- src/content/images/the-rosette-nebula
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
} from "./catalog/sizes.ts";

const { folder, file, frontmatter, refresh } = entryFromArguments("catalog");
const name: string =
  frontmatter.simbad ??
  fail(
    `${file} needs simbad: with the name SIMBAD knows the photographed object by, such as M 101.`,
  );

const row = await simbadRow(name);
const sharpless = row.sharpless ? sharplessNumber(row.sharpless) : undefined;
const size = simbadSize(row) ?? (await sharplessSizeOf(name, row, sharpless));
const sizes: CatalogSizes = { [name]: size };
const saved = path.join(folder, "catalog.json");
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
