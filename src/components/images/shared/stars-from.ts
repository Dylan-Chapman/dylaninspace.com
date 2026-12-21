/** Fetches an image's stars once, for the photograph and every trip through them. */
import { readStars, type Stars } from "@/utils/stars";

// The stars, by the file they're read from. They're kept once read, since
// reading them again would hold up a switch from one trip or view to another.
const starsRead = new Map<string, Promise<Stars>>();

export function starsFrom(file: string) {
  let read = starsRead.get(file);
  if (!read) {
    read = fetch(file)
      .then((response) => {
        if (!response.ok) throw new Error(`No stars at ${file}`);
        return response.arrayBuffer();
      })
      .then(readStars);
    // A failed read is tried again the next time the stars are asked for.
    read.catch(() => starsRead.delete(file));
    starsRead.set(file, read);
  }
  return read;
}
