/** A link to an object's English Wikipedia article, on the page or in the viewer. */
export function wikipediaLink(title: string, heading?: string) {
  // Wikipedia tells articles of the same name apart by a word in parentheses.
  const name = title.replace(/ \([^)]+\)$/, "").replaceAll("'", "’");
  return {
    href: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
    label: name === heading ? "Wikipedia" : `${name} on Wikipedia`,
  };
}
