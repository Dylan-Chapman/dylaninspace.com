// src/utils/paths.ts
import { getCollection, type CollectionEntry } from "astro:content";
import { idToBasename, idToPath } from "./content";
import type { PostCollectionEntry, PostCollectionKey } from "./types";

/** Public section roots (single source of truth) */
export const ROUTES = {
  home: { label: "Home", href: "/" as const },
  blog: { label: "Blog", href: "/blog/" as const },
  series: { label: "Series", href: "/blog/series/" as const },
  astro: { label: "Astrophotography", href: "/astrophotography/" as const },
} as const;

export type RouteKey = keyof typeof ROUTES;
export type RouteLink = (typeof ROUTES)[RouteKey];

/** Map collections to their breadcrumb "section" */
export const COLLECTION_TO_SECTION: Record<PostCollectionKey, RouteKey> = {
  blogPosts: "blog",
  seriesPosts: "series",
  astrophotography: "astro",
  page: "home",
};

/** Reserved top-level segments under /blog to prevent collisions */
export const RESERVED_BLOG_SEGMENTS = new Set<string>(["series"]);

/** Throw if a blog post slug would collide with /blog/series/* */
function assertNoSeriesCollision(slug: string) {
  const [head] = slug.split("/");
  if (RESERVED_BLOG_SEGMENTS.has(head)) {
    throw new Error(
      `Blog post slug "${slug}" collides with reserved /blog/${head} namespace`
    );
  }
}

/** Content-relative slug from entry.id using your rule */
export function getEntrySlug(entry: PostCollectionEntry): string {
  return idToPath(entry);
}

/** /blog/{post-id} */
export function getBlogPostHref(entry: PostCollectionEntry): string {
  const slug = getEntrySlug(entry);
  assertNoSeriesCollision(slug);
  return `${ROUTES.blog.href}${slug}`;
}

/** /blog/series/{series-id} */
export function getSeriesHref(seriesKey: string): string {
  return `${ROUTES.series.href}${seriesKey}`;
}

/** /blog/series/{series-id}/{post-id} */
export function getSeriesPostHref(seriesKey: string, partSlug: string): string {
  return `${getSeriesHref(seriesKey)}/${partSlug}`;
}

/** /astrophotography/{post-id} */
export function getAstroHref(entry: PostCollectionEntry): string {
  return `${ROUTES.astro.href}${getEntrySlug(entry)}`;
}

/**
 * Generic resolver for any post-like entry.
 * NOTE: For seriesPosts you MUST supply { seriesKey }.
 */
export function getEntryHref(
  entry: PostCollectionEntry,
  opts?: { seriesKey?: string }
): string {
  switch (entry.collection) {
    case "blogPosts":
      return getBlogPostHref(entry);
    case "astrophotography":
      return getAstroHref(entry);
    case "seriesPosts": {
      const partSlug = getEntrySlug(entry);
      const seriesKey = opts?.seriesKey;
      if (!seriesKey) {
        throw new Error("getEntryHref(seriesPosts) requires opts.seriesKey");
      }
      return getSeriesPostHref(seriesKey, partSlug);
    }
    case "page":
    default:
      // Pages live directly under /{id}
      return `/${getEntrySlug(entry)}`;
  }
}

/**
 * Static paths helper for a given collection.
 * Keeps your existing pages lean.
 */
export async function getStaticPathsForCollection<K extends PostCollectionKey>(
  collection: K,
  filter?: (entry: CollectionEntry<K>) => boolean
) {
  const entries = await getCollection(collection, filter);
  return entries.map((entry) => ({
    params: { id: idToBasename(entry) },
    props: { entry },
  }));
}
