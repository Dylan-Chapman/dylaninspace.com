/**
 * The site's entries as pages and lists show them: the published pieces,
 * images and recordings, newest first, with their links, glyphs, tags and
 * reading times.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import type { EntryLink } from "@/utils/links";
import type { GlyphChoice } from "@/utils/glyphs/glyph";
import { inFilePixels } from "@/utils/measured-pixels";
import { lengthOf } from "@/recording-files";
import { relatedTo } from "@/utils/related";

export type Piece = CollectionEntry<"writing">;
/**
 * An image, with its plate solve and outlines in its photograph file's
 * pixels, and how many of those pixels each pixel they were measured in
 * spans.
 */
export type ImageEntry = CollectionEntry<"images"> & { measuredScale: number };
export type Recording = CollectionEntry<"recordings">;
type Entry = Piece | CollectionEntry<"images"> | Recording;

// Drafts are shown by the dev server only, so they can be read in place
// before they're published.
const published = (entry: Entry) => import.meta.env.DEV || !entry.data.draft;
const newestFirst = (a: { date: Date }, b: { date: Date }) =>
  b.date.valueOf() - a.date.valueOf();

export async function pieces(): Promise<Piece[]> {
  const all = await getCollection("writing", published);
  return all.sort((a, b) => newestFirst(a.data, b.data));
}

export async function images(): Promise<ImageEntry[]> {
  const all = await getCollection("images", published);
  return all.map(inFilePixelsOf).sort((a, b) => newestFirst(a.data, b.data));
}

export async function recordings(): Promise<Recording[]> {
  const all = await getCollection("recordings", published);
  return all.sort((a, b) => newestFirst(a.data, b.data));
}

function inFilePixelsOf(image: CollectionEntry<"images">): ImageEntry {
  try {
    const { data, scale } = inFilePixels(image.data);
    return { ...image, data, measuredScale: scale };
  } catch (error) {
    throw new Error(`${image.id}: ${(error as Error).message}`, {
      cause: error,
    });
  }
}

export const pieceHref = (piece: Piece) => `/writing/${piece.id}`;
export const imageHref = (image: CollectionEntry<"images">) =>
  `/photography/${image.id}`;
export const recordingHref = (recording: Recording) =>
  `/recordings/${recording.id}`;

function hrefOf(entry: Entry) {
  switch (entry.collection) {
    case "writing":
      return pieceHref(entry);
    case "images":
      return imageHref(entry);
    case "recordings":
      return recordingHref(entry);
  }
}

/** The published entries related to one, newest first, for the list at the end of its page. */
export async function relatedEntries(entry: Entry) {
  const relatable = (other: Entry) => ({
    entry: other,
    address: hrefOf(other).slice(1),
    related: other.data.related,
  });
  // Drafts are left out only at the end, so that naming one doesn't stop the
  // build as a misspelled address does.
  const all = [
    ...(await getCollection("writing")),
    ...(await getCollection("images")),
    ...(await getCollection("recordings")),
  ].map(relatable);
  return relatedTo(relatable(entry), all)
    .map((related) => related.entry)
    .filter(published)
    .sort((a, b) => newestFirst(a.data, b.data))
    .map((related) => ({
      title: related.data.title,
      href: hrefOf(related),
      kind: kindOf(related),
      date: related.data.date,
    }));
}

/**
 * The entries just before and after one in a list sorted newest first, for the
 * links at the end of its page. The first entry has no newer one, and the last
 * no older one.
 */
export function neighborsOf<T extends Entry>(
  list: T[],
  entry: T,
  href: (entry: T) => string,
): { newer?: EntryLink; older?: EntryLink } {
  const i = list.findIndex((other) => other.id === entry.id);
  const link = (other?: T) =>
    other && { href: href(other), title: other.data.title };
  return { newer: link(list[i - 1]), older: link(list[i + 1]) };
}

/** The line about a recording in lists and shared links: its description, or else what it sounds like. */
export const recordingSummary = ({ data }: Recording) =>
  data.description ?? data.sound;

const KINDS = {
  writing: "Writing",
  images: "Photograph",
  recordings: "Recording",
};
const kindOf = (entry: Entry) => KINDS[entry.collection];

/** The glyph chosen for an entry in the glyph explorer, or else one drawn from its slug. */
export const glyphOf = (entry: Entry): GlyphChoice =>
  entry.data.glyph ?? { seed: entry.id };

/** An entry's tags as one label, such as "Nebula, Narrowband", or nothing when it has none. */
export const tagsOf = (entry: Entry) => entry.data.tags.join(", ") || undefined;

/** How long a piece takes to read, such as "9 min read", at about 230 words a minute. */
export function readingTime(piece: Piece) {
  const words = (piece.body ?? "")
    // Leave out MDX's import lines and the tags of components and HTML.
    .replace(/^(import|export) .*$/gm, "")
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter((word) => /\w/.test(word)).length;
  return `${Math.max(1, Math.round(words / 230))} min read`;
}

/** Every entry for the archive, newest first, with what its row shows. */
export async function archive() {
  const rows = [
    ...(await pieces()).map((piece) => ({
      slug: piece.id,
      title: piece.data.title,
      href: pieceHref(piece),
      date: piece.data.date,
      kind: kindOf(piece),
      length: readingTime(piece),
      excerpt: piece.data.description,
      glyph: glyphOf(piece),
    })),
    ...(await images()).map((image) => ({
      slug: image.id,
      title: image.data.title,
      href: imageHref(image),
      date: image.data.date,
      kind: kindOf(image),
      length: undefined,
      excerpt: image.data.description,
      glyph: glyphOf(image),
    })),
    ...(await recordings()).map((recording) => ({
      slug: recording.id,
      title: recording.data.title,
      href: recordingHref(recording),
      date: recording.data.date,
      kind: kindOf(recording),
      length: lengthOf(recording),
      excerpt: recordingSummary(recording),
      glyph: glyphOf(recording),
    })),
  ];
  return rows.sort(newestFirst);
}
