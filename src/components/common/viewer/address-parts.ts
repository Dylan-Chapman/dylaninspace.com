/** Reads and writes the part of a viewer's address after the #, such as #recording?low=1200&at=18.5. */

/** Returns a function that says whether an address is `name`'s, such as "#recording", with or without values. */
export const isAddressOf = (name: string) => (hash: string) =>
  hash === name || hash.startsWith(`${name}?`);

/** An address with its values, each written as in "at=18.5". */
export const addressWith = (name: string, values: string[]) =>
  values.length ? `${name}?${values.join("&")}` : name;

export const valuesIn = (hash: string) =>
  new URLSearchParams(hash.slice(hash.indexOf("?") + 1 || hash.length));

/** The number a value gives, or nothing if it isn't one. */
export function numberIn(text: string | null | undefined) {
  // An empty value counts as missing, where Number would read it as 0.
  const number = text?.trim() ? Number(text) : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
}
