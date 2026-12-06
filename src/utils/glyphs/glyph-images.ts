/**
 * Glyphs drawn as image files: the favicon in a browser's tab, the icon a
 * phone shows when the site is saved to its home screen, and the share image
 * shown with a link to a page. Uses sharp to measure and draw the images, so
 * it runs at build time only.
 */
import sharp from "sharp";
import { defaultForm, drawForm, glyphSvg, type GlyphChoice } from "./glyph";

// The site's colors: ink-900, rose-200, clay-400 for the moon and night-900
// for the sky.
const INK = "#2a2925";
const ROSE = "#ecc7b6";
const CLAY = "#d98b6f";
export const SKY = "#1c2030";

// On the page a glyph's lines are 0.7 pixels wide at any size, and its dots
// are drawn as short lines 1.6, 2.4 and 3.2 pixels wide.
const PAGE_LINE = 0.7;
const DOTS: Record<string, number> = { dot: 1.6, "dot-m": 2.4, node: 3.2 };

// A glyph is drawn in a 220-unit square, with its drawing in the middle 200.
const BOX = { x: -10, y: -10, side: 220 };

interface Look {
  /** The icon's width in pixels. */
  size: number;
  /** The width of its lines in pixels. */
  line: number;
  color: string;
  orbit: boolean;
  /** Fill the square behind the glyph with the sky, and leave a margin around it. */
  tile?: boolean;
}

const round = (n: number) => +n.toFixed(2);

/**
 * The glyph as a standalone SVG. On the page, the site's styles set how wide
 * a glyph's lines and dots are; an icon is shown outside the page, so its
 * widths and colors are written into the SVG instead. Every width is scaled
 * so that a line is `line` units wide.
 */
function standalone(svg: string, line: number, color: string) {
  const k = line / PAGE_LINE;
  return (
    svg
      .replace(/ class="glyph[^"]*"/, "")
      .replace(/ aria-hidden="true"/, "")
      .replace(
        "<svg ",
        `<svg xmlns="http://www.w3.org/2000/svg" color="${color}" `,
      )
      .replace(
        /stroke-width="([\d.]+)"/g,
        (_, w) => `stroke-width="${round(w * k)}"`,
      )
      .replace(
        /class="(dot|dot-m|node)"/g,
        (_, c) => `stroke-width="${round(DOTS[c] * k)}"`,
      )
      .replace(
        /r="2.6" fill="var\(--accent\)"/,
        `r="${round(Math.max(2.6, line * 1.8))}" fill="${CLAY}"`,
      )
      // Faint lines are lost at an icon's size, so every line is drawn at full strength.
      .replace(/ opacity="[^"]*"/g, "")
  );
}

/** The part of the glyph's square that its lines cover, found by drawing it large. */
async function measure(svg: string) {
  const px = 512;
  const sized = svg.replace("<svg ", `<svg width="${px}" height="${px}" `);
  const { info } = await sharp(Buffer.from(sized))
    .trim()
    .toBuffer({ resolveWithObject: true });
  const unit = BOX.side / px;
  return {
    x: BOX.x - (info.trimOffsetLeft ?? 0) * unit,
    y: BOX.y - (info.trimOffsetTop ?? 0) * unit,
    width: info.width * unit,
    height: info.height * unit,
  };
}

/** The glyph cropped to its lines and centered in a square, as an SVG. */
async function iconSvg(choice: GlyphChoice, look: Look) {
  const margin = look.tile ? 1.35 : 1.06;
  // Lines are thicker in an icon than on the page, so draw the glyph with as
  // many lines as a page glyph would have with lines that thick.
  const drawing = drawForm(choice.form ?? defaultForm, choice.seed, {
    size: (look.size / margin) * (PAGE_LINE / look.line),
    wide: choice.wide,
  });
  const svg = glyphSvg(drawing, choice.seed, {
    hideOrbit: !look.orbit || choice["hide-orbit"],
  });

  // Measure once with lines sized for the whole square, then size the lines
  // for the cropped one.
  const lineIn = (side: number) => (look.line * side) / look.size;
  const first = await measure(standalone(svg, lineIn(BOX.side), look.color));
  const side = Math.max(first.width, first.height) * margin;
  const x = round(first.x + first.width / 2 - side / 2);
  const y = round(first.y + first.height / 2 - side / 2);

  let out = standalone(svg, lineIn(side), look.color).replace(
    /viewBox="[^"]*"/,
    `viewBox="${x} ${y} ${round(side)} ${round(side)}"`,
  );
  if (look.tile) {
    out = out.replace(
      /(<svg[^>]*>)/,
      `$1<rect x="${x}" y="${y}" width="${round(side)}" height="${round(side)}" fill="${SKY}" stroke="none"/>`,
    );
  }
  return out;
}

async function iconPng(choice: GlyphChoice, look: Look) {
  const svg = (await iconSvg(choice, look)).replace(
    "<svg ",
    `<svg width="${look.size}" height="${look.size}" `,
  );
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * The favicon for browsers that show SVG icons: ink lines, which turn rose
 * when the browser is in dark mode so the icon shows on a dark tab. Its lines
 * are a pixel wide when it's shown at 16 pixels, as it is in most tabs.
 */
export async function faviconSvg(choice: GlyphChoice) {
  const svg = await iconSvg(choice, {
    size: 16,
    line: 1,
    color: INK,
    orbit: false,
  });
  const dark = `<style>@media (prefers-color-scheme: dark) { svg { color: ${ROSE}; } }</style>`;
  return svg.replace(/(<svg[^>]*>)/, `$1${dark}`);
}

/**
 * The favicon for browsers that don't show SVG icons, as an ICO file holding
 * the glyph at 16, 32 and 48 pixels. A PNG image can't change with dark mode,
 * so each size is the rose glyph on a square of sky, which shows on light and
 * dark tabs alike.
 */
export async function faviconIco(choice: GlyphChoice) {
  const sizes = [16, 32, 48];
  const images = await Promise.all(
    sizes.map((size) =>
      iconPng(choice, {
        size,
        line: size / 16,
        color: ROSE,
        orbit: false,
        tile: true,
      }),
    ),
  );
  return ico(sizes.map((size, i) => ({ size, png: images[i] })));
}

/**
 * The 180-pixel icon an iPhone or iPad shows when the site is saved to its
 * home screen. iOS fills a transparent background with black, so the glyph
 * is on a square of sky, with its orbit and moon.
 */
export function touchIcon(choice: GlyphChoice) {
  return iconPng(choice, {
    size: 180,
    line: 3,
    color: ROSE,
    orbit: true,
    tile: true,
  });
}

/**
 * What a share image shows, for someone who can't see it. `whose` names the
 * glyph, as in "The piece’s glyph".
 */
export function shareImageAlt(choice: GlyphChoice, whose: string) {
  const orbit = choice["hide-orbit"] ? "" : ", with an orbit and its moon";
  return `${whose}: a line drawing in rose on a dark blue sky${orbit}.`;
}

/**
 * The picture shown with a link to a page when it's shared in a message or a
 * post: the glyph with its orbit, rose on the sky, 1200 by 630 pixels.
 */
export async function shareImage(choice: GlyphChoice) {
  const [width, height] = [1200, 630];
  const glyph = await iconPng(choice, {
    size: height,
    line: 2.5,
    color: ROSE,
    orbit: true,
    tile: true,
  });
  return sharp({
    create: { width, height, channels: 3, background: SKY },
  })
    .composite([{ input: glyph, left: (width - height) / 2, top: 0 }])
    .png()
    .toBuffer();
}

/**
 * An ICO file holding PNG images: a 6-byte header, a 16-byte entry for each
 * image giving its size and where its bytes start, then the images.
 */
function ico(images: { size: number; png: Buffer }[]) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); // an icon, not a cursor
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4); // color planes
    head.writeUInt16LE(32, at + 6); // bits per pixel
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
}
