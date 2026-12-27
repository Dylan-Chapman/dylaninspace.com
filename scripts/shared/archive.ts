/** Asking the Gaia archive, SIMBAD, VizieR and the NASA Exoplanet Archive a query, and saving their answers. */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { SIMBAD_HOSTS, VIZIER_HOSTS } from "../../src/utils/archive-hosts.ts";
import { isVizierTable, parseCsv, parseVizierTsv, type CsvRow } from "./csv.ts";
import { fail } from "./fail.ts";

export interface Archive {
  name: string;
  /** Tried in turn until one takes the query. */
  addresses: string[];
}

export const GAIA: Archive = {
  name: "the Gaia archive",
  addresses: ["https://gea.esac.esa.int/tap-server/tap"],
};

export const SIMBAD: Archive = {
  name: "SIMBAD",
  addresses: SIMBAD_HOSTS.map((host) => `${host}/simbad/sim-tap`),
};

export const VIZIER: Archive = {
  name: "VizieR",
  addresses: VIZIER_HOSTS.map((host) => `${host}/viz-bin/asu-tsv`),
};

/** Text written into an ADQL query, in quotes, with a quote inside it doubled as ADQL reads it. */
export const adqlText = (text: string) => `'${text.replaceAll("'", "''")}'`;

const CACHE = path.join("fetched", "archives");

// More rows than this means the query went wrong, such as a sky region read
// inside out, so the archive stops there.
const MOST_ROWS = 1_000_000;

/**
 * Runs an ADQL query on an archive and returns the rows of its answer, which
 * have the columns the query asks for. Each answer is saved and used again
 * for the same query, unless `refresh` is set.
 */
export async function askArchive<Row extends CsvRow>(
  archive: Archive,
  query: string,
  { refresh = false } = {},
): Promise<Row[]> {
  const csv = await savedAnswer(archive, query, "csv", refresh, () =>
    runQuery(archive, query),
  );
  return parseCsv(csv) as Row[];
}

/**
 * Asks VizieR for rows of one of its catalogs, with the query written as
 * VizieR's address takes it, such as `-source=VII/20/catalog&Sh2=275`. Each
 * answer is saved like the archives' are.
 */
export async function askVizier<Row extends CsvRow>(
  query: string,
  { refresh = false } = {},
): Promise<Row[]> {
  const tsv = await savedAnswer(VIZIER, query, "tsv", refresh, () =>
    fetchVizier(query),
  );
  return parseVizierTsv(tsv) as Row[];
}

const EXOPLANETS = {
  name: "the NASA Exoplanet Archive",
  address: "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
};

/** Runs an ADQL query on the NASA Exoplanet Archive, and saves the answer like the other archives' are. */
export async function askExoplanetArchive<Row extends CsvRow>(
  query: string,
  { refresh = false } = {},
): Promise<Row[]> {
  const { name, address } = EXOPLANETS;
  const csv = await savedAnswer(EXOPLANETS, query, "csv", refresh, async () => {
    console.log(`Asking ${name}…`);
    const response = await fetch(address, {
      method: "POST",
      body: new URLSearchParams({ query, format: "csv" }),
    });
    const text = await response.text();
    if (!response.ok || !isTable(text))
      fail(`Could not read the table from ${name} (HTTP ${response.status}).`);
    return text;
  });
  return parseCsv(csv) as Row[];
}

/** The saved answer to a query, or else a new one from `ask`, which is then saved. */
export async function savedAnswer(
  archive: Pick<Archive, "name">,
  query: string,
  extension: string,
  refresh: boolean,
  ask: () => Promise<string>,
): Promise<string> {
  const saved = path.join(
    CACHE,
    `${createHash("sha256").update(query).digest("hex").slice(0, 16)}.${extension}`,
  );
  if (!refresh && fs.existsSync(saved)) {
    const answer = fs.readFileSync(saved, "utf8");
    const usable =
      extension === "tsv"
        ? isVizierTable(answer, query)
        : extension !== "csv" || isTable(answer);
    if (usable) {
      console.log(`Using the answer from ${archive.name} saved in ${saved}.`);
      return answer;
    }
  }
  const answer = await ask();
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(saved, answer);
  return answer;
}

// An archive can return an HTML error page even for a completed query.
export function isTable(answer: string) {
  const text = answer.trimStart();
  return text.length > 0 && !text.startsWith("<");
}

async function fetchVizier(query: string): Promise<string> {
  for (const address of VIZIER.addresses) {
    console.log(`Asking VizieR (${address})…`);
    try {
      const response = await fetch(`${address}?${query}`);
      const text = await response.text();
      if (response.ok && isVizierTable(text, query)) return text;
      console.warn(
        response.ok
          ? "VizieR returned an incomplete table or an error."
          : `It didn't answer: ${response.status} ${response.statusText}`,
      );
    } catch (error) {
      console.warn(`It couldn't be reached: ${(error as Error).message}`);
    }
  }
  return fail("None of VizieR's addresses answered.");
}

async function runQuery(archive: Archive, query: string): Promise<string> {
  const job = await startJob(archive, query);

  let phase: string;
  for (let wait = 1000; ; wait = Math.min(wait * 1.5, 10_000)) {
    phase = (await (await fetch(`${job}/phase`)).text()).trim();
    if (!["PENDING", "QUEUED", "EXECUTING"].includes(phase)) break;
    await new Promise((done) => setTimeout(done, wait));
  }
  if (phase !== "COMPLETED") {
    const error = await (await fetch(`${job}/error`)).text();
    fail(`The query to ${archive.name} ended as ${phase}: ${error}`);
  }
  const result = await fetch(`${job}/results/result`);
  const csv = await result.text();
  if (!result.ok || !isTable(csv))
    fail(
      `Could not read the table from ${archive.name} (HTTP ${result.status}). Run the command again to retry.`,
    );
  // Anonymous jobs are deleted after a few days anyway; this frees the space now.
  await fetch(job, {
    method: "POST",
    body: new URLSearchParams({ ACTION: "DELETE" }),
    redirect: "manual",
  });

  if (csv.split("\n").length > MOST_ROWS) {
    fail(
      `${archive.name} sent back ${MOST_ROWS} rows or more, far more than one photograph holds, so the sky region was probably read wrong.`,
    );
  }
  return csv;
}

/** Starts the query at the first address that takes it, and returns the job's address. */
async function startJob(archive: Archive, query: string): Promise<string> {
  for (const address of archive.addresses) {
    console.log(`Asking ${archive.name} (${address})…`);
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
    }).then(
      (response) => ({ response, error: undefined }),
      (error: Error) => ({ response: undefined, error }),
    );
    const job = started.response?.headers.get("location");
    if (job) return job;
    console.warn(
      `It didn't start the query: ${started.error?.message ?? `${started.response?.status} ${started.response?.statusText}`}`,
    );
  }
  return fail(`None of ${archive.name}'s addresses took the query.`);
}
