import { getCollection, type CollectionEntry } from "astro:content";
import { devContentEnabled } from "./post";

export type DevNoteEntry = CollectionEntry<"devNotes">;

export async function loadDevNotes(
  filter?: (entry: DevNoteEntry) => boolean
): Promise<DevNoteEntry[]> {
  if (!devContentEnabled) {
    return [];
  }

  return getCollection("devNotes", filter);
}
