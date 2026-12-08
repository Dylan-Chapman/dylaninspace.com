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
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { parse } from "yaml";
import {
  NO_COLOR,
  pixelToSky,
  skyToPixel,
  writeStars,
} from "../src/utils/stars.ts";

const GAIA = ["https://gea.esac.esa.int/tap-server/tap"];
// SIMBAD's own service, then a mirror of it for when that's down.
const SIMBAD = [
  "https://simbad.cds.unistra.fr/simbad/sim-tap",
  "https://simbad.idia.ac.za/simbad/sim-tap",
];

// How far past each edge of the photograph to include stars, as a fraction of
// its width and height. Stars just outside it can come into view when the
// 3D view moves the viewpoint sideways.
const MARGIN = 0.05;

// More rows than this means the query went wrong, such as a sky region read
// inside out, so the archive stops there.
const MOST_ROWS = 1_000_000;

const LIGHT_YEARS_PER_PARSEC = 3.261563777;

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const folder = args.find((arg) => !arg.startsWith("--"));
if (!folder) {
  fail(
    "Give the entry's folder, such as npm run stars -- src/content/images/the-rosette-nebula",
  );
}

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
const solve = depth["plate-solve"];
const nebula = depth.distance;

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

const left = -MARGIN * width;
const right = (1 + MARGIN) * width;
const top = -MARGIN * height;
const bottom = (1 + MARGIN) * height;
const corners = [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
].map(([x, y]) => pixelToSky(solve, x, y));
const [centerRa, centerDec] = pixelToSky(solve, width / 2, height / 2);
const radius = Math.max(
  ...corners.map(([ra, dec]) => degreesApart(centerRa, centerDec, ra, dec)),
);

// Gaia's own table of stars, joined to Bailer-Jones et al.'s distances. A
// star without a parallax has no distance there, and is left out; those are
// almost all fainter than magnitude 20. The archive finds the stars in a
// circle quickly but searches the whole sky for a polygon, so the circle
// around the photograph picks them out and the polygon trims the corners.
// The kind of change in brightness Gaia saw in a star comes from its table of
// variable stars, which most stars aren't in.
//
// Gaia works out each star's temperature by fitting its spectrum, and fits
// many O, B and A stars a second time with models made for hot stars. Both
// fits are saved, and the panel decides how far to trust each. The hot-star
// fit also runs on some stars SIMBAD lists as type A5 or cooler, and makes
// them far too hot: NGC 2244 349, an A9 star near 7,400 K, comes out at
// 17,380 K. Gaia's own quality flags don't pick those out, so the hot-star fit
// isn't saved for those stars. Each fit comes with a range the temperature
// probably lies in, which is saved only when it's wider than a fifth of the
// temperature. A narrower range doesn't change what the panel says.
const COOLER_THAN_A5 = /^(A[5-9]|[FGKM])/;
const WIDE = 0.2;
const fixed = (n) => n.toFixed(6);
const query = `
SELECT g.source_id, g.ra, g.dec, g.phot_g_mean_mag, g.bp_rp,
  g.parallax, g.parallax_error, g.ruwe,
  g.teff_gspphot, g.teff_gspphot_lower, g.teff_gspphot_upper,
  d.r_med_geo, d.r_lo_geo, d.r_hi_geo,
  d.r_med_photogeo, d.r_lo_photogeo, d.r_hi_photogeo,
  v.best_class_name, a.teff_esphs, a.teff_esphs_uncertainty
FROM gaiadr3.gaia_source AS g
JOIN external.gaiaedr3_distance AS d ON d.source_id = g.source_id
LEFT JOIN gaiadr3.vari_classifier_result AS v ON v.source_id = g.source_id
LEFT JOIN gaiadr3.astrophysical_parameters AS a ON a.source_id = g.source_id
WHERE 1 = CONTAINS(
  POINT('ICRS', g.ra, g.dec),
  CIRCLE('ICRS', ${fixed(centerRa)}, ${fixed(centerDec)}, ${fixed(radius + 0.001)})
) AND 1 = CONTAINS(
  POINT('ICRS', g.ra, g.dec),
  POLYGON('ICRS', ${corners.flat().map(fixed).join(", ")})
)`.trim();

const rows = parseCsv(await fetchFromArchive("the Gaia archive", GAIA, query));
console.log(
  `Gaia has ${rows.length} stars with distances in this patch of sky.`,
);

// SIMBAD lists the stars that astronomers have written about, by all their
// names, Gaia DR3's among them. Its positions can differ slightly from
// Gaia's, so the circle is a little wider, and stars are matched by name.
const simbadQuery = `
SELECT i.id, b.main_id, b.otype, b.sp_type, b.nbref
FROM ident AS i
JOIN basic AS b ON b.oid = i.oidref
WHERE i.id LIKE 'Gaia DR3 %' AND 1 = CONTAINS(
  POINT('ICRS', b.ra, b.dec),
  CIRCLE('ICRS', ${fixed(centerRa)}, ${fixed(centerDec)}, ${fixed(radius + 0.01)})
)`.trim();
const listed = new Map(
  parseCsv(await fetchFromArchive("SIMBAD", SIMBAD, simbadQuery)).map((row) => [
    row.id.slice("Gaia DR3 ".length),
    row,
  ]),
);

// Keep the stars that fall on the photograph or in the margin around it,
// brightest first. Bailer-Jones et al. give two distances: from the parallax
// alone (geometric), and from the parallax with the star's color and
// brightness (photogeometric), which is closer for most faint stars. Use the
// second where there is one.
const stars = rows
  .map((row) => {
    const [x, y] = skyToPixel(solve, row.ra, row.dec);
    const photogeometric = row.r_med_photogeo != null;
    const hotStarFit = !COOLER_THAN_A5.test(
      listed.get(row.source_id)?.sp_type ?? "",
    );
    return {
      x,
      y,
      magnitude: row.phot_g_mean_mag,
      color: row.bp_rp,
      distance: photogeometric ? row.r_med_photogeo : row.r_med_geo,
      nearest: photogeometric ? row.r_lo_photogeo : row.r_lo_geo,
      farthest: photogeometric ? row.r_hi_photogeo : row.r_hi_geo,
      details: {
        gaia: row.source_id,
        parallax: rounded(row.parallax, 3),
        parallaxError: rounded(row.parallax_error, 3),
        ruwe: rounded(row.ruwe, 2),
        temperature: rounded(row.teff_gspphot, -1),
        temperatureRange: wideRange(
          row.teff_gspphot,
          row.teff_gspphot_lower,
          row.teff_gspphot_upper,
        ),
        ...(hotStarFit && {
          hotStarTemperature: rounded(row.teff_esphs, -1),
          hotStarTemperatureRange:
            row.teff_esphs_uncertainty == null
              ? undefined
              : wideRange(
                  row.teff_esphs,
                  row.teff_esphs - row.teff_esphs_uncertainty,
                  row.teff_esphs + row.teff_esphs_uncertainty,
                ),
        }),
        variable: row.best_class_name ?? undefined,
        fromParallaxAlone: photogeometric ? undefined : true,
        ...fromSimbad(listed.get(row.source_id)),
      },
    };
  })
  .filter(
    (star) =>
      star.x >= left &&
      star.x <= right &&
      star.y >= top &&
      star.y <= bottom &&
      star.magnitude != null &&
      star.distance != null,
  )
  // Stars equally bright are ordered by their Gaia number, so fetching again
  // saves them in the same order.
  .sort(
    (a, b) =>
      a.magnitude - b.magnitude ||
      (BigInt(a.details.gaia) < BigInt(b.details.gaia) ? -1 : 1),
  );

checkPlateSolve(
  await sharp(photograph)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true }),
  stars,
);

// Distances are saved as whole light-years in 16 bits, so anything further
// than 65,535 light-years is saved as that.
const FURTHEST = 65535;
const lightYears = (parsecs) =>
  Math.min(FURTHEST, Math.round(parsecs * LIGHT_YEARS_PER_PARSEC));
const tooFar = stars.filter(
  (star) => lightYears(star.farthest) === FURTHEST,
).length;
if (tooFar) {
  console.warn(
    `${tooFar} stars may be further than ${FURTHEST.toLocaleString("en-US")} light-years, ` +
      "and are saved as at most that far.",
  );
}
const count = stars.length;
const file = writeStars({
  count,
  x: Float32Array.from(stars, (star) => star.x),
  y: Float32Array.from(stars, (star) => star.y),
  distance: Uint16Array.from(stars, (star) => lightYears(star.distance)),
  nearest: Uint16Array.from(stars, (star) => lightYears(star.nearest)),
  farthest: Uint16Array.from(stars, (star) => lightYears(star.farthest)),
  magnitude: Uint16Array.from(stars, (star) =>
    Math.round(star.magnitude * 1000),
  ),
  color: Int16Array.from(stars, (star) =>
    star.color == null ? NO_COLOR : Math.round(star.color * 1000),
  ),
});
const saved = path.join(folder, "stars.bin");
fs.writeFileSync(saved, file);
// One star to a line, so a diff of two fetches shows which stars changed.
fs.writeFileSync(
  path.join(folder, "star-details.json"),
  `[\n${stars.map((star) => JSON.stringify(star.details)).join(",\n")}\n]\n`,
);

const named = stars.filter((star) => star.details.simbad).length;
const inFront = stars.filter(
  (star) => star.distance * LIGHT_YEARS_PER_PARSEC < nebula,
).length;
console.log(
  `Saved ${count} stars to ${saved} (${(file.byteLength / 1e6).toFixed(1)} MB): ` +
    `${inFront} in front of the photographed object at ${nebula.toLocaleString("en-US")} light-years ` +
    `and ${count - inFront} behind it. SIMBAD lists ${named} of them.`,
);

/**
 * What SIMBAD knows about a star, for star-details.json. Its main name is
 * written with single spaces and without the marks SIMBAD puts before some
 * names to say what kind of object they are, so "*  12 Mon" becomes "12 Mon"
 * and "Cl* NGC 2244 PS 129" becomes "NGC 2244 PS 129". Only those marks are
 * removed: "C*", the catalog of carbon stars, also ends in "*" but is part of
 * the name.
 */
function fromSimbad(row) {
  if (!row) return {};
  return {
    simbad: row.main_id
      .replace(/^(\*|\*\*|V\*|Cl\*|EM\*|NAME) +/, "")
      .replace(/ +/g, " "),
    kind: row.otype ?? undefined,
    spectralType: row.sp_type ?? undefined,
    papers: row.nbref || undefined,
  };
}

/** How far apart two points on the sky are, in degrees. */
function degreesApart(ra1, dec1, ra2, dec2) {
  const r = Math.PI / 180;
  const a =
    Math.sin(((dec2 - dec1) * r) / 2) ** 2 +
    Math.cos(dec1 * r) *
      Math.cos(dec2 * r) *
      Math.sin(((ra2 - ra1) * r) / 2) ** 2;
  return (2 * Math.asin(Math.sqrt(a))) / r;
}

/**
 * A measurement rounded to `places` decimal places, or to tens with -1, or
 * nothing if Gaia didn't make it, so it's left out of star-details.json.
 */
function rounded(value, places) {
  if (value == null) return undefined;
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

/**
 * The range a temperature probably lies in, rounded to tens, if it's wider
 * than a fifth of the temperature, or nothing if it's narrower or missing.
 */
function wideRange(temperature, low, high) {
  if (temperature == null || low == null || high == null) return undefined;
  if (high - low <= WIDE * temperature) return undefined;
  return [rounded(low, -1), rounded(high, -1)];
}

/** A path in the frontmatter, which is relative to the entry's folder. */
function resolve(file) {
  return file.startsWith("@/")
    ? path.join("src", file.slice(2))
    : path.join(folder, file);
}

/**
 * Looks for each moderately bright star on the photograph: the middle of the
 * light in a small box around where the plate solve puts it should be close
 * to that spot. The brightest stars are skipped because they're saturated
 * and spread out, and fainter ones because they're lost in the nebula.
 */
function checkPlateSolve({ data, info }, stars) {
  const R = 4;
  const offsets = [];
  let looked = 0;
  for (const star of stars) {
    if (star.magnitude < 11 || star.magnitude > 13.5) continue;
    const cx = Math.round(star.x - 0.5);
    const cy = Math.round(star.y - 0.5);
    if (cx < R || cy < R || cx >= info.width - R || cy >= info.height - R)
      continue;
    looked++;
    const at = (dx, dy) => data[(cy + dy) * info.width + cx + dx];
    let background = 255;
    let peak = 0;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        background = Math.min(background, at(dx, dy));
        peak = Math.max(peak, at(dx, dy));
      }
    }
    // A star too faint to stand out from the nebula around it can't be
    // measured, so it doesn't count for or against the plate solve.
    if (peak - background < 60) continue;
    let total = 0;
    let sumX = 0;
    let sumY = 0;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const light = at(dx, dy) - background;
        total += light;
        sumX += light * (cx + dx + 0.5);
        sumY += light * (cy + dy + 0.5);
      }
    }
    offsets.push(Math.hypot(sumX / total - star.x, sumY / total - star.y));
  }
  offsets.sort((a, b) => a - b);
  const median = offsets[offsets.length >> 1];
  const measured = offsets.length;
  const close = offsets.filter((offset) => offset < 2).length;
  console.log(
    `Checked the plate solve: of ${looked} stars from magnitude 11 to 13.5 on the photograph, ` +
      `${measured} stand out clearly, and ${close} of those are found within 2 pixels of where ` +
      `it puts them (half within ${median?.toFixed(2)} pixels).`,
  );
  if (measured === 0) {
    fail(
      "None of those stars stand out where the plate solve puts them, so it can't be checked. " +
        "Check that its pixels are counted from the top-left corner, with y increasing downward.",
    );
  }
  if (close < measured / 2) {
    fail(
      "Fewer than half of those stars are where the plate solve puts them. Check that its " +
        "pixels are counted from the top-left corner, with y increasing downward.",
    );
  }
}

/**
 * Runs a query as an asynchronous job on an archive and returns the result as
 * CSV, or the saved result of the same query from an earlier run. Each of the
 * archive's addresses is tried in turn until one takes the query.
 */
async function fetchFromArchive(archive, addresses, query) {
  const cache = path.join("node_modules", ".cache", "stars");
  const saved = path.join(
    cache,
    `${createHash("sha256").update(query).digest("hex").slice(0, 16)}.csv`,
  );
  if (!refresh && fs.existsSync(saved)) {
    console.log(`Using the answer from ${archive} saved in ${saved}.`);
    return fs.readFileSync(saved, "utf8");
  }

  let job;
  for (const address of addresses) {
    console.log(`Asking ${archive} (${address}) about the stars…`);
    const started = await fetch(`${address}/async`, {
      method: "POST",
      redirect: "manual",
      body: new URLSearchParams({
        REQUEST: "doQuery",
        LANG: "ADQL",
        FORMAT: "csv",
        MAXREC: String(MOST_ROWS),
        PHASE: "RUN",
        QUERY: query,
      }),
    }).catch((error) => ({ error }));
    job = started.headers?.get("location");
    if (job) break;
    console.warn(
      `It didn't start the query: ${started.error?.message ?? `${started.status} ${started.statusText}`}`,
    );
  }
  if (!job) fail(`None of ${archive}'s addresses took the query.`);

  let phase;
  for (let wait = 1000; ; wait = Math.min(wait * 1.5, 10_000)) {
    phase = (await (await fetch(`${job}/phase`)).text()).trim();
    if (!["PENDING", "QUEUED", "EXECUTING"].includes(phase)) break;
    await new Promise((done) => setTimeout(done, wait));
  }
  if (phase !== "COMPLETED") {
    const error = await (await fetch(`${job}/error`)).text();
    fail(`The query to ${archive} ended as ${phase}: ${error}`);
  }
  const csv = await (await fetch(`${job}/results/result`)).text();
  // Anonymous jobs are deleted after a few days anyway; this frees the space now.
  await fetch(job, {
    method: "POST",
    body: new URLSearchParams({ ACTION: "DELETE" }),
    redirect: "manual",
  });

  if (csv.split("\n").length > MOST_ROWS) {
    fail(
      `${archive} sent back ${MOST_ROWS} rows or more, far more than one photograph holds, so the sky region was probably read wrong.`,
    );
  }
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(saved, csv);
  return csv;
}

/**
 * Rows of a CSV, as objects keyed by column, with null for empty values.
 * Numbers are read as numbers, except Gaia's star numbers, which are too long
 * to keep exactly, and anything in quotes, such as a star's name in SIMBAD;
 * words, such as the kinds of variable star, stay as they are.
 */
function parseCsv(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/).map(splitCsvLine);
  return lines.map((line) =>
    Object.fromEntries(
      line.map(({ value, quoted }, i) => {
        const name = header[i].value;
        if (quoted) return [name, value];
        if (value === "") return [name, null];
        const number = Number(value);
        const keep = name === "source_id" || Number.isNaN(number);
        return [name, keep ? value : number];
      }),
    ),
  );
}

/** The fields of one line of CSV, each with whether it was in quotes. */
function splitCsvLine(line) {
  const fields = [{ value: "", quoted: false }];
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const field = fields.at(-1);
    const char = line[i];
    if (inQuotes && char === '"' && line[i + 1] === '"') {
      field.value += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
      field.quoted = true;
    } else if (char === "," && !inQuotes) {
      fields.push({ value: "", quoted: false });
    } else {
      field.value += char;
    }
  }
  return fields;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
