/**
 * Reference cards show the start of an article on another site, fetched when
 * the site is built. Each article's text is saved on disk for a while, so a
 * build doesn't fetch it again every time and still works when the other site
 * can't be reached.
 */
import fs from "node:fs/promises";
import path from "node:path";

// Saved with the installed packages, which are never committed.
const SAVED = path.join(process.cwd(), "node_modules", ".cache", "references");
// A request that takes longer than this gives up, so a slow site can't hold
// up the build. The card then shows only the article's title and link.
const TIMEOUT_MS = 10_000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Article {
  title: string;
  url: string;
  /** The article's first sentences, as plain text. */
  extract: string;
}

/**
 * An article's text, fetched by `fetchArticle` or read from the copy saved
 * within the last `days`. `key` names everything the text depends on, such as
 * the article and how much of it to show, so a card that asks for more of an
 * article doesn't get a shorter copy saved for another card. When fetching
 * fails, an older copy is used if there is one.
 */
export async function savedArticle(
  source: string,
  key: string,
  days: number,
  fetchArticle: () => Promise<Article>,
): Promise<Article> {
  const name = key.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const file = path.join(SAVED, source, `${name}.json`);
  const saved: { savedAt: number; article: Article } | undefined = await fs
    .readFile(file, "utf-8")
    .then(JSON.parse)
    .catch(() => undefined);
  if (saved && Date.now() - saved.savedAt < days * DAY_MS) {
    return saved.article;
  }

  try {
    const article = await fetchArticle();
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify({ savedAt: Date.now(), article }));
    return article;
  } catch (error) {
    if (!saved) throw error;
    console.warn(
      `Couldn't fetch ${key} from ${source}, so the copy saved earlier is used: ${String(error)}`,
    );
    return saved.article;
  }
}

/** Fetch a page, giving up after a while, and fail unless it was found. */
export async function fetchPage(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${url} answered with ${response.status}`);
  }
  return response;
}
