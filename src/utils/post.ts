import { getCollection, type CollectionEntry } from "astro:content";
import { makeSeries } from "./series";
import type { PostCollectionEntry, SeriesInfo } from "./types";

type ReadingTimeMeta = {
  words: number;
  minutes: number;
  label: string;
  ariaLabel: string;
};

const WORDS_PER_MINUTE = 180;
const importContentScope = (import.meta.env as Record<string, string | undefined>)["CONTENT_SCOPE"];
const processContentScope =
  typeof process !== "undefined" ? process.env?.CONTENT_SCOPE : undefined;
const allowNonPublicContent =
  import.meta.env.DEV || importContentScope === "dev" || processContentScope === "dev";

export const devContentEnabled = allowNonPublicContent;


function stripMarkdown(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/<!\-\-[\s\S]*?\-\->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^\)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/^\s*(import|export)\s.+$/gm, " ")
    .replace(/[\*#>~_`]/g, " ")
    .replace(/\r?\n+/g, " ");
}

export function estimateReadingTime(body: string | undefined | null): ReadingTimeMeta {
  if (!body) {
    return { words: 0, minutes: 0, label: "", ariaLabel: "" };
  }

  const text = stripMarkdown(body).trim();
  const words = text.length === 0 ? 0 : text.split(/\s+/).filter(Boolean).length;

  if (words === 0) {
    return { words: 0, minutes: 0, label: "", ariaLabel: "" };
  }

  const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));

  return {
    words,
    minutes,
    label: `~${minutes} minutes to read at a careful pace`,
    ariaLabel: `${minutes} minute read`,
  };
}

// A general-purpose predicate to determine if an entry should be publicly visible.
export function isPubliclyVisible(entry: PostCollectionEntry): boolean {
  const visibility = (entry.data as any).visibility;
  if (visibility && visibility !== "public" && !allowNonPublicContent) {
    return false;
  }

  // Handle the 'draft' flag (exists on blog posts and series posts)
  if ("draft" in entry.data && entry.data.draft === true) {
    return false;
  }

  // Exclude any post with a future publication date
  const pubDate = (entry.data as any).pubDate;
  if (pubDate instanceof Date && pubDate > new Date()) {
    return false;
  }

  return true;
}
// Convenience: local predicate used by some callers.
export function isSeriesPost(
  entry: PostCollectionEntry
): entry is CollectionEntry<"seriesPosts"> {
  return entry.collection === "seriesPosts";
}

// Convenience: derive series key from blog entry slug.
export function getSeriesKey(
  entry: CollectionEntry<"seriesPosts">
): string | null {
  const parts = entry.id.split("/"); // ["<seriesKey>", "<slug>.<ext>"]
  return parts[0] ?? null;
}

// Shared loader so callers don't duplicate fetching logic
export async function loadSeriesCollections() {
  const [allSeriesPosts, allSeriesMeta] = await Promise.all([
    getCollection("seriesPosts"),
    getCollection("seriesMeta"),
  ]);
  return { allSeriesPosts, allSeriesMeta };
}

// Get series info for any post entry
export async function getSeriesInfo(
  entry: PostCollectionEntry
): Promise<SeriesInfo> {
  if (!isSeriesPost(entry)) return { isSeries: false };

  const { allSeriesPosts, allSeriesMeta } = await loadSeriesCollections();
  const series = makeSeries(allSeriesPosts, allSeriesMeta);
  return series.infoFor(entry);
}

/**
 * Creates a function that can efficiently get series info for any post.
 * Delegates to makeSeries() for precomputed lookups.
 */
export function createSeriesInfoGetter(
  allSeriesPosts: CollectionEntry<"seriesPosts">[],
  allSeriesMeta: CollectionEntry<"seriesMeta">[]
) {
  const series = makeSeries(allSeriesPosts, allSeriesMeta);

  return function getSeriesInfoFor(entry: PostCollectionEntry): SeriesInfo {
    if (!isSeriesPost(entry)) return { isSeries: false };
    return series.infoFor(entry);
  };
}

export async function loadSeriesInfoGetter() {
  const { allSeriesPosts, allSeriesMeta } = await loadSeriesCollections();
  return createSeriesInfoGetter(allSeriesPosts, allSeriesMeta);
}
