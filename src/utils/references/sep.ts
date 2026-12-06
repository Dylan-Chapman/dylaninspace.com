/**
 * The start of an article in the Stanford Encyclopedia of Philosophy, for a
 * reference card. The encyclopedia has no API, so the text is read from the
 * article's page.
 */
import { fetchPage, savedArticle, type Article } from "./reference-base";

// The named entities the encyclopedia's pages use, mostly for punctuation.
const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

function decodeEntities(text: string) {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (entity, name: string) => {
      if (name[0] === "#") {
        const hex = name[1].toLowerCase() === "x";
        return String.fromCodePoint(
          parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10),
        );
      }
      return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
    },
  );
}

/** The text in a piece of HTML, with its scripts, styles and tags left out. */
function textOf(html: string) {
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

/**
 * Cut text down to about `length` characters, at the end of a sentence if
 * one ends near there, or else with an ellipsis.
 */
function shorten(text: string, length: number) {
  if (text.length <= length) return text;
  const cut = text.slice(0, length);
  const lastSentence = cut.lastIndexOf(". ");
  return lastSentence > length * 0.7
    ? cut.slice(0, lastSentence + 1)
    : `${cut.trimEnd()}…`;
}

/**
 * The article's introduction, which comes before its table of contents. Some
 * articles don't mark it, and for those it's the first few paragraphs that
 * hold more than a few words.
 */
function introduction(html: string, length: number) {
  const marked = html.match(
    /<div id="preamble"[^>]*>([\s\S]*?)(?=<div id="toc"|<h2|<div class="footnotes")/i,
  );
  if (marked) return shorten(textOf(marked[1]), length);

  let text = "";
  for (const paragraph of html.match(/<p[^>]*>[\s\S]*?<\/p>/gi) ?? []) {
    const words = textOf(paragraph);
    if (words.length > 20) text += `${words} `;
    if (text.length >= length) break;
  }
  return shorten(text.trim(), length);
}

/**
 * About the first `length` characters of the article whose address ends in
 * `slug`, such as "identity-time", fetched for the site at the address `site`.
 */
export function sepArticle(
  slug: string,
  length: number,
  site: string,
): Promise<Article> {
  return savedArticle("sep", `${slug} ${length}`, 90, async () => {
    const url = `https://plato.stanford.edu/entries/${slug}/`;
    const html = await (await fetchPage(url, site)).text();
    const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const extract = introduction(html, length);
    if (!extract) {
      throw new Error(`Couldn't find the introduction of ${url}`);
    }
    return { title: heading ? textOf(heading[1]) : slug, url, extract };
  });
}
