/**
 * Fetches the size on the sky of an astrophotography image's photographed
 * object from SIMBAD, or, for a cloud of glowing hydrogen SIMBAD lists no
 * size for, from Sharpless's catalog on VizieR, and saves it in the entry's
 * folder as sizes.json. The page turns it into light-years with the entry's
 * `distance`. Fill in the entry's `simbad` frontmatter first, then run:
 *
 *   npm run sizes -- src/content/images/the-rosette-nebula
 *
 * Pass --refresh to ask the archives again instead of using saved answers.
 */
import fs from "node:fs";
import path from "node:path";
import {
  describeSize,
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

const { folder, file, frontmatter, refresh } = entryFromArguments("sizes");
const name: string =
  frontmatter.simbad ??
  fail(
    `${file} needs simbad: with the name SIMBAD knows the photographed object by, such as M 101.`,
  );

const size = await sizeOf(name);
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

/** The object's size from SIMBAD, or else from the Sharpless catalog. */
async function sizeOf(name: string): Promise<CatalogSize> {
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
  const fromSimbad = simbadSize(row);
  if (fromSimbad) return fromSimbad;

  const number = row.sharpless && sharplessNumber(row.sharpless);
  if (!number) {
    fail(
      `SIMBAD lists no size for ${name} (${row.main_id}), and it isn't in the Sharpless catalog either.`,
    );
  }
  console.log(
    `SIMBAD lists no size for ${name}, so asking the Sharpless catalog for Sh2-${number}.`,
  );
  const [cloud] = await askVizier<SharplessRow>(sharplessQuery(number), {
    refresh,
  });
  return (
    (cloud && sharplessSize(cloud)) ??
    fail(`The Sharpless catalog gives no size for Sh2-${number}.`)
  );
}
