import { ReferenceCache } from "./reference-base";

export interface SEPPageContent {
  title: string;
  url: string;
  extract: string;
  author: string | null;
  pubDate: string | null;
  exists: boolean;
}

export interface FetchOptions {
  maxLength?: number;
}

/**
 * Clean HTML and extract text content
 */
function extractTextFromHTML(html: string): string {
  // Remove script and style tags
  let text = html.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    "",
  );
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, " ");

  // Decode HTML entities
  text = decodeEntities(text);

  // Clean up whitespace
  text = text.replace(/\s+/g, " ").trim();

  return text;
}

// The named entities that SEP articles use for punctuation.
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

function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (entity, name: string) => {
      if (name[0] === "#") {
        const code =
          name[1].toLowerCase() === "x"
            ? parseInt(name.slice(2), 16)
            : parseInt(name.slice(1), 10);
        return String.fromCodePoint(code);
      }
      return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
    },
  );
}

/**
 * Extract preamble/introduction from SEP article
 */
function extractPreamble(html: string, maxLength: number): string {
  // Try to find the preamble div (intro section before table of contents)
  const preambleMatch = html.match(
    /<div id="preamble"[^>]*>([\s\S]*?)(?=<div id="toc"|<h2|<div class="footnotes")/i,
  );

  if (preambleMatch) {
    const preambleHTML = preambleMatch[1];
    let text = extractTextFromHTML(preambleHTML);

    // Truncate to approximately maxLength characters at sentence boundary
    if (text.length > maxLength) {
      const truncated = text.substring(0, maxLength);
      const lastPeriod = truncated.lastIndexOf(". ");
      if (lastPeriod > maxLength * 0.7) {
        text = truncated.substring(0, lastPeriod + 1);
      } else {
        text = truncated.trimEnd() + "…";
      }
    }

    return text;
  }

  // Fallback: extract first few paragraphs
  const paragraphs = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
  if (paragraphs && paragraphs.length > 0) {
    let text = "";
    for (const p of paragraphs.slice(0, 3)) {
      const pText = extractTextFromHTML(p);
      if (pText.length > 20) {
        // Skip very short paragraphs
        text += pText + " ";
        if (text.length >= maxLength) break;
      }
    }

    if (text.length > maxLength) {
      const truncated = text.substring(0, maxLength);
      const lastPeriod = truncated.lastIndexOf(". ");
      if (lastPeriod > maxLength * 0.7) {
        text = truncated.substring(0, lastPeriod + 1);
      } else {
        text = truncated.trimEnd() + "…";
      }
    }

    return text.trim();
  }

  return "";
}

/**
 * Extract metadata from SEP article
 */
function extractMetadata(html: string): {
  author: string | null;
  pubDate: string | null;
} {
  let author: string | null = null;
  let pubDate: string | null = null;

  // Try to find author in citation info
  const authorMatch = html.match(/<span class="author">([^<]+)<\/span>/i);
  if (authorMatch) {
    author = authorMatch[1].trim();
  }

  // Try to find publication date
  const pubDateMatch = html.match(
    /<span class="pubdate">(?:First published|Published)\s+([^<]+)<\/span>/i,
  );
  if (pubDateMatch) {
    pubDate = pubDateMatch[1].trim();
  }

  return { author, pubDate };
}

/**
 * Fetch content from Stanford Encyclopedia of Philosophy
 */
async function fetchFromSEP(
  slug: string,
  options: FetchOptions = {},
): Promise<SEPPageContent> {
  const { maxLength = 500 } = options;

  const url = `https://plato.stanford.edu/entries/${slug}/`;

  const response = await fetch(url);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`SEP entry not found: ${slug}`);
    }
    throw new Error(`SEP fetch error: ${response.status}`);
  }

  const html = await response.text();

  // Extract title from <h1> tag
  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = titleMatch ? extractTextFromHTML(titleMatch[1]) : slug;

  // Extract metadata
  const { author, pubDate } = extractMetadata(html);

  // Extract preamble/introduction
  const extract = extractPreamble(html, maxLength);

  if (!extract) {
    throw new Error(`Could not extract content from SEP entry: ${slug}`);
  }

  return {
    title,
    url,
    extract,
    author,
    pubDate,
    exists: true,
  };
}

// Create SEP cache instance
const sepCache = new ReferenceCache<SEPPageContent>({
  cacheName: "sep",
  cacheDays: 90,
  fetchContent: fetchFromSEP,
  getTitle: (content) => content.title,
});

// Export convenience functions
export const fetchSEPPage = (slug: string, options?: FetchOptions) =>
  sepCache.fetch(slug, options);

export const clearCache = (slug?: string) => sepCache.clear(slug);

export const getCacheStats = () => sepCache.getStats();
