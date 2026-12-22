/** Which entries are related, when only one of the two has to name the other. */

export interface Relatable {
  /** The entry's address on the site without its first slash, such as `photography/the-rosette-nebula`. */
  address: string;
  /** The addresses of the entries it names as related. */
  related: string[];
}

/** The entries that this one names, and those that name it, in the order of the list. */
export function relatedTo<T extends Relatable>(entry: Relatable, all: T[]) {
  const missing = entry.related.find(
    (address) => !all.some((other) => other.address === address),
  );
  if (missing !== undefined) {
    throw new Error(
      `${entry.address}: no entry is at "${missing}". Write a related entry as its address, such as photography/the-rosette-nebula.`,
    );
  }
  return all.filter(
    (other) =>
      other.address !== entry.address &&
      (entry.related.includes(other.address) ||
        other.related.includes(entry.address)),
  );
}
