/** Finding English Wikipedia articles by the catalog identifiers Wikidata lists. */
import config from "../../src/config.mjs";
import { savedAnswer } from "./archive.ts";
import { fail } from "./fail.ts";

interface Match {
  id: { value: string };
  title: { value: string };
}

async function matches(pattern: string, refresh: boolean): Promise<Match[]> {
  const query = `SELECT DISTINCT ?id ?title WHERE {
    ${pattern}
    ?article schema:about ?object ;
      schema:isPartOf <https://en.wikipedia.org/> ;
      schema:name ?title .
  }`;
  const answer = await savedAnswer(
    { name: "Wikidata" },
    query,
    "json",
    refresh,
    async () => {
      console.log("Asking Wikidata for English Wikipedia articles…");
      const response = await fetch("https://query.wikidata.org/sparql", {
        method: "POST",
        headers: { "User-Agent": `DylanInSpace/1.0 (${config.url})` },
        body: new URLSearchParams({ query, format: "json" }),
      });
      if (!response.ok)
        fail(
          `Wikidata couldn't answer: ${response.status} ${response.statusText}`,
        );
      // A timed-out query can end in the middle of a row. Only save complete answers.
      const data = await response.json();
      return JSON.stringify(data.results.bindings);
    },
  );
  return JSON.parse(answer);
}

const singleSpaces = (id: string) => id.trim().replace(/ +/g, " ");

export function articleLookup(rows: Match[]) {
  const titles = new Map<string, string | undefined>();
  for (const { id, title } of rows) {
    const key = singleSpaces(id.value);
    if (!titles.has(key)) titles.set(key, title.value);
    else if (titles.get(key) !== title.value) titles.set(key, undefined);
  }
  return (...ids: string[]) => {
    let article: string | undefined;
    for (const id of ids) {
      const key = singleSpaces(id);
      if (!titles.has(key)) continue;
      const title = titles.get(key);
      if (!title || (article && article !== title)) return undefined;
      article = title;
    }
    return article;
  };
}

export async function wikipediaArticles(
  names: string[],
  { refresh, stars = false }: { refresh: boolean; stars?: boolean },
) {
  // Fewer Gaia sources have articles across the whole sky than there are
  // stars in a single rich field. The same saved answer serves every image.
  const rows = stars ? await matches("?object wdt:P13228 ?id .", refresh) : [];
  const ids = [...new Set(names.map(singleSpaces))].sort();
  const batch = 1000;
  for (let i = 0; i < ids.length; i += batch) {
    const values = ids
      .slice(i, i + batch)
      .map((id) => JSON.stringify(id))
      .join(" ");
    rows.push(
      ...(await matches(
        `VALUES ?id { ${values} }
    ?object (wdt:P3083|wdt:P528) ?id .`,
        refresh,
      )),
    );
  }
  return articleLookup(rows);
}
