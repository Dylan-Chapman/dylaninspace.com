/** The start of a Wikipedia article, for a reference card. */
import {
  fetchPage,
  MissingArticle,
  savedArticle,
  type Article,
} from "./reference-base";

interface QueryResponse {
  query?: {
    pages?: Record<
      string,
      { title: string; extract?: string; fullurl?: string; missing?: "" }
    >;
  };
}

// Wikipedia's plain-text summaries keep some math as LaTeX, such as
// "{\displaystyle x}", which would read as noise on a card.
function withoutMath(text: string) {
  return text
    .replace(/\{\\(?:displaystyle|textstyle)\s+[^}]*\}/g, "")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

/**
 * The first `sentences` sentences of the article with this title, fetched for
 * the site at the address `site`.
 */
export function wikipediaArticle(
  title: string,
  sentences: number,
  site: string,
): Promise<Article> {
  // Wikipedia reads "|" as a list of several titles.
  if (title.includes("|")) {
    throw new MissingArticle(
      `"${title}" names more than one Wikipedia article`,
    );
  }
  return savedArticle("wikipedia", `${title} ${sentences}`, 30, async () => {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      titles: title,
      prop: "extracts|info",
      inprop: "url",
      exsentences: String(sentences),
      explaintext: "1",
      exsectionformat: "plain",
      redirects: "1",
    });
    const response = await fetchPage(
      `https://en.wikipedia.org/w/api.php?${params}`,
      site,
    );
    const data: QueryResponse = await response.json();
    const page = Object.values(data.query?.pages ?? {})[0];
    if (!page || "missing" in page) {
      throw new MissingArticle(`Wikipedia has no article called "${title}"`);
    }
    return {
      title: page.title,
      url:
        page.fullurl ??
        `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      extract: withoutMath(page.extract ?? ""),
    };
  });
}
