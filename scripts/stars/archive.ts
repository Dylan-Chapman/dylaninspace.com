/** Asking the Gaia archive and SIMBAD a query, and saving their answers. */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseCsv, type CsvRow } from "./csv.ts";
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

// SIMBAD's own service, then a mirror of it for when that's down.
export const SIMBAD: Archive = {
  name: "SIMBAD",
  addresses: [
    "https://simbad.cds.unistra.fr/simbad/sim-tap",
    "https://simbad.idia.ac.za/simbad/sim-tap",
  ],
};

const CACHE = path.join("node_modules", ".cache", "stars");

// More rows than this means the query went wrong, such as a sky region read
// inside out, so the archive stops there.
const MOST_ROWS = 1_000_000;

/**
 * Runs a query on an archive and returns the rows of its answer, or the saved
 * answer to the same query from an earlier run, unless `refresh` is set.
 * The rows have the columns the query asks for.
 */
export async function askArchive<Row extends CsvRow>(
  archive: Archive,
  query: string,
  { refresh = false } = {},
): Promise<Row[]> {
  const saved = path.join(
    CACHE,
    `${createHash("sha256").update(query).digest("hex").slice(0, 16)}.csv`,
  );
  if (!refresh && fs.existsSync(saved)) {
    console.log(`Using the answer from ${archive.name} saved in ${saved}.`);
    return parseCsv(fs.readFileSync(saved, "utf8")) as Row[];
  }
  const csv = await runQuery(archive, query);
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(saved, csv);
  return parseCsv(csv) as Row[];
}

/** Runs a query as an asynchronous job on an archive and returns its answer as CSV. */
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
  const csv = await (await fetch(`${job}/results/result`)).text();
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

/** Starts the query on the first of the archive's addresses that takes it, and returns the job's address. */
async function startJob(archive: Archive, query: string): Promise<string> {
  for (const address of archive.addresses) {
    console.log(`Asking ${archive.name} (${address}) about the stars…`);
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
