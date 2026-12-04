import { ReferenceCache } from "./reference-base";

export interface WikipediaPageContent {
  title: string;
  pageId: number;
  extract: string;
  url: string;
  thumbnail: string | null;
  exists: boolean;
  html?: string;
}

export interface FetchOptions {
  extract?: boolean;
  html?: boolean;
  sentences?: number;
}

interface WikipediaApiResponse {
  query?: {
    pages?: Record<string, WikipediaPage>;
  };
}

interface WikipediaPage {
  title: string;
  pageid: number;
  extract?: string;
  fullurl?: string;
  thumbnail?: {
    source: string;
  };
  missing?: boolean;
}

interface WikipediaParseResponse {
  parse?: {
    text?: {
      "*": string;
    };
  };
}

/**
 * Clean Wikipedia extract text by removing LaTeX/math markup
 */
function cleanExtract(text: string): string {
  if (!text) return "";

  // Remove {\displaystyle ...} patterns
  let cleaned = text.replace(/\{\\displaystyle\s+[^}]*\}/g, "");

  // Remove other common LaTeX patterns like {\textstyle ...}
  cleaned = cleaned.replace(/\{\\textstyle\s+[^}]*\}/g, "");

  // Remove stray backslashes from LaTeX commands
  cleaned = cleaned.replace(/\\[a-zA-Z]+/g, "");

  // Clean up multiple spaces
  cleaned = cleaned.replace(/\s+/g, " ");

  // Clean up space before punctuation
  cleaned = cleaned.replace(/\s+([.,;:!?])/g, "$1");

  return cleaned.trim();
}

/**
 * Fetch content from Wikipedia API
 */
async function fetchFromWikipedia(
  title: string,
  options: FetchOptions = {}
): Promise<WikipediaPageContent> {
  const { extract = true, html = false, sentences = 3 } = options;

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    titles: title,
    prop: "extracts|info|pageimages",
    inprop: "url",
    exsentences: sentences.toString(),
    explaintext: extract ? "1" : "0",
    exsectionformat: "plain",
    piprop: "thumbnail",
    pithumbsize: "300",
    redirects: "1",
  });

  const response = await fetch(
    `https://en.wikipedia.org/w/api.php?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(`Wikipedia API error: ${response.status}`);
  }

  const data: WikipediaApiResponse = await response.json();
  const pages = data.query?.pages || {};
  const page = Object.values(pages)[0];

  if (!page || page.missing) {
    throw new Error(`Wikipedia page not found: ${title}`);
  }

  const content: WikipediaPageContent = {
    title: page.title,
    pageId: page.pageid,
    extract: cleanExtract(page.extract || ""),
    url:
      page.fullurl ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    thumbnail: page.thumbnail?.source || null,
    exists: !page.missing,
  };

  // Fetch HTML content if requested
  if (html) {
    const htmlParams = new URLSearchParams({
      action: "parse",
      format: "json",
      page: title,
      prop: "text",
      redirects: "1",
    });

    const htmlResponse = await fetch(
      `https://en.wikipedia.org/w/api.php?${htmlParams.toString()}`
    );

    if (htmlResponse.ok) {
      const htmlData: WikipediaParseResponse = await htmlResponse.json();
      content.html = htmlData.parse?.text?.["*"] || "";
    }
  }

  return content;
}

// Create Wikipedia cache instance
const wikipediaCache = new ReferenceCache<WikipediaPageContent>({
  cacheName: "wikipedia",
  cacheDays: 30,
  fetchContent: fetchFromWikipedia,
  getTitle: (content) => content.title,
});

// Export convenience functions
export const fetchWikipediaPage = (title: string, options?: FetchOptions) =>
  wikipediaCache.fetch(title, options);

export const clearCache = (title?: string) => wikipediaCache.clear(title);

export const getCacheStats = () => wikipediaCache.getStats();
