/**
 * Fetches what an astrophotography image's finder chart draws, and saves it
 * in src/utils/sky/: the stars bright enough to see from a dark site, from
 * the Yale Bright Star Catalog, each constellation's lines, from
 * d3-celestial, and the brighter stars' names, from the IAU. Run it with:
 *
 *   npm run sky-charts
 *
 * The data change only if the catalogs do, so this rarely needs running.
 */
import fs from "node:fs";
import path from "node:path";
import { fail } from "./stars/fail.ts";

const FOLDER = path.join("src", "utils", "sky");

// The faintest stars saved. A chart of a smaller patch of sky shows fainter
// stars, down to this.
const FAINTEST = 6.5;
// The faintest stars whose names are saved. Fainter ones' names are known
// to few people.
const FAINTEST_NAMED = 4;

// VizieR, then its mirror at Harvard for when that's down.
const VIZIER = [
  "https://vizier.cds.unistra.fr/viz-bin/asu-tsv",
  "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv",
];
// The IAU's catalog of star names, kept by its Working Group on Star Names.
const IAU_STAR_NAMES =
  "https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt";
const D3_CELESTIAL =
  "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data";

async function fetchText(addresses: string[]) {
  for (const address of addresses) {
    try {
      const response = await fetch(address);
      const text = await response.text();
      // VizieR answers with an HTML page, not an error, when it's down.
      if (response.ok && !text.trimStart().startsWith("<")) return text;
      console.warn(`${address} didn't answer; trying the next address.`);
    } catch {
      console.warn(`${address} couldn't be reached; trying the next address.`);
    }
  }
  return fail(`Couldn't fetch ${addresses[0]} or its mirrors.`);
}

// Rounded to 0.001°, a few arcseconds, which is far finer than a chart shows.
const round = (value: number, places = 3) => Number(value.toFixed(places));
const position = ([ra, dec]: number[]) => [round((ra + 360) % 360), round(dec)];

async function brightStars() {
  const query = `?-source=V/50/catalog&-out=_RAJ2000,_DEJ2000,Vmag&-oc.form=d&Vmag=<${FAINTEST}&-sort=Vmag&-out.max=unlimited`;
  const tsv = await fetchText(VIZIER.map((address) => address + query));
  // Data rows are the lines made only of numbers; the rest is the header.
  const stars = tsv
    .split("\n")
    .map((line) => line.trim().split("\t").map(Number))
    .filter((row) => row.length === 3 && row.every(Number.isFinite))
    .map(([ra, dec, magnitude]) => [
      ...position([ra, dec]),
      round(magnitude, 2),
    ])
    .toSorted((a, b) => a[2] - b[2]);
  if (stars.length < 2000) fail(`Only ${stars.length} stars came back.`);
  return stars;
}

interface Feature {
  id: string;
  geometry: { coordinates: number[][][] };
}

/** A d3-celestial file's lines for each constellation, by its IAU abbreviation. */
async function byConstellation(file: string) {
  const { features } = JSON.parse(
    await fetchText([`${D3_CELESTIAL}/${file}`]),
  ) as { features: Feature[] };
  const saved: Record<string, number[][][]> = {};
  for (const { id, geometry } of features) {
    saved[id] = [
      ...(saved[id] ?? []),
      ...geometry.coordinates.map((line) => line.map(position)),
    ];
  }
  if (Object.keys(saved).length !== 88)
    fail(`${file} has ${Object.keys(saved).length} constellations, not 88.`);
  return saved;
}

/**
 * The stars the IAU has named, down to FAINTEST_NAMED, brightest first, each
 * its position, magnitude and name. Each row of the catalog is a star; its
 * name, with any accents, is in the second column, and the right ascension,
 * declination and the date the name was approved end it, before any note.
 */
async function starNames() {
  const text = await fetchText([IAU_STAR_NAMES]);
  const named = text
    .split("\n")
    .filter((line) => line.trim() !== "" && !/^[#$]/.test(line))
    .flatMap((line) => {
      const fields = line.trim().split(/\s+/);
      const dated = fields.findIndex((field) =>
        /^\d{4}-\d\d-\d\d$/.test(field),
      );
      const [magnitude, band] = fields.slice(dated - 6, dated - 4);
      const [ra, dec] = fields.slice(dated - 2, dated).map(Number);
      return band === "V" && Number(magnitude) <= FAINTEST_NAMED
        ? [
            [
              ...position([ra, dec]),
              round(Number(magnitude), 2),
              line.slice(18, 36).trim(),
            ],
          ]
        : [];
    })
    .toSorted((a, b) => (a[2] as number) - (b[2] as number));
  if (named.length < 200) fail(`Only ${named.length} named stars came back.`);
  return named;
}

function save(file: string, data: unknown) {
  fs.writeFileSync(path.join(FOLDER, file), JSON.stringify(data) + "\n");
  console.log(`Saved ${path.join(FOLDER, file)}.`);
}

save("bright-stars.json", await brightStars());
save(
  "constellation-lines.json",
  await byConstellation("constellations.lines.json"),
);
save("star-names.json", await starNames());
