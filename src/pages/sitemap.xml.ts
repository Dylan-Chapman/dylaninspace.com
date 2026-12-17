// Every page a search engine should find, with the date each piece was
// published. Images leave the date out, since theirs is when the photograph
// was first shared anywhere, which can be years before its page existed.
import type { APIRoute } from "astro";
import { imageHref, images, pieceHref, pieces } from "@/entries";

const SECTIONS = ["/", "/writing", "/images", "/archive", "/about"];

export const GET: APIRoute = async ({ site }) => {
  const pages = [
    ...SECTIONS.map((path) => ({ path, date: undefined })),
    ...(await pieces()).map((p) => ({ path: pieceHref(p), date: p.data.date })),
    ...(await images()).map((i) => ({ path: imageHref(i), date: undefined })),
  ];
  const urls = pages.map(
    ({ path, date }) =>
      `<url><loc>${new URL(path, site).href}</loc>` +
      (date ? `<lastmod>${date.toISOString().slice(0, 10)}</lastmod>` : "") +
      `</url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
