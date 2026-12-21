/**
 * Makes the textures for the sky and the paper: the grain from the scanned
 * fiber texture, and the sky's haze from sky.svg. Run it with `npm run grain`
 * after changing a setting below, the fiber texture, sky.svg, or the sky or
 * paper colors in src/css/style.css, then look over the sky and the paper on
 * every page before committing the new images.
 *
 * The fiber texture is gray around a middle gray. Laid over a color with an
 * "overlay" blend, it darkens and lightens that color in small specks without
 * changing it overall. Browsers can do that blend themselves, but Firefox
 * redoes it on every frame while the page scrolls, which makes scrolling lag.
 * So this works the blend out ahead of time for one dark color (the sky) and
 * one light color (the paper), and saves each result as a transparent image of
 * black and white specks that the browser draws like any other image.
 *
 * For a speck that the overlay blend would shift by d (from -1 to 1):
 * - On a dark color, a darker speck is black at opacity |d|, which matches
 *   the blend on any dark color. A lighter speck is white, at an opacity
 *   worked out for the sky's color.
 * - On a light color, a lighter speck is white at opacity d, which matches
 *   the blend on any light color. A darker speck is a darker shade of the
 *   paper's color, worked out for the paper's color.
 *
 * The sky's haze is drawn from noise filters in sky.svg. A browser draws those
 * filters again at every zoom level, and on a phone that takes several
 * seconds, during which the screen doesn't update and taps land on whatever
 * has moved under them. So the haze is saved as an image too, and again in
 * gray for the neutral sky behind photographs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { seamlessTile } from "./grain/seamless-tile.ts";

// How strong the grain is. 1 matches an overlay blend of the fiber texture;
// lower is fainter and higher is rougher.
const SKY_STRENGTH = 1;
const PAPER_STRENGTH = 1;

// How bright the lighter specks on the sky are, compared with the darker
// ones. Below 1, the sky's grain reads as dark flecks more than light ones.
const SKY_HIGHLIGHTS = 1;

const textures = new URL("../src/assets/textures/", import.meta.url);
const css = readFileSync(
  new URL("../src/css/style.css", import.meta.url),
  "utf8",
);

/** A color token from the stylesheet, as red, green and blue from 0 to 1. */
function token(name) {
  const hex = css.match(
    new RegExp(`--color-${name}:\\s*#([0-9a-f]{6})`, "i"),
  )?.[1];
  if (!hex) throw new Error(`No color --color-${name} in style.css`);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
const mix = (a, b, amount) => a.map((x, i) => x * (1 - amount) + b[i] * amount);
const average = (values) =>
  values.reduce((sum, x) => sum + x, 0) / values.length;

// The sky's color, and the paper's lightest color, where its text sits.
const sky = token("night-900");
const paper = mix(token("paper-50"), token("paper-100"), 0.5);

// On a dark color the overlay blend lightens by color × d, and white at
// opacity a lightens by (1 − color) × a, so a = d × color / (1 − color).
const skyLightOpacity = average(sky.map((c) => c / (1 - c)));
// On a light color the overlay blend darkens by (1 − color) × d. A shade of
// 2 × color − 1 at opacity |d| darkens it by exactly that.
const paperShade = paper.map((c) => Math.round((2 * c - 1) * 255));

// Opacity is rounded to coarser steps where a step changes the drawn color by
// less than one level out of 255, which makes the files much smaller. On the
// sky, a black speck only darkens an already dark color; on the paper, every
// speck changes a light color by a small fraction of its opacity.
const SKY_DARK_STEP = 12;
const PAPER_STEP = 6;

const { data: fiber, info } = await sharp(
  fileURLToPath(new URL("fiber.webp", textures)),
)
  .raw()
  .toBuffer({ resolveWithObject: true });
const pixels = info.width * info.height;
const skyGrain = Buffer.alloc(pixels * 4);
const paperGrain = Buffer.alloc(pixels * 4);

const clamp = (x) => Math.max(-1, Math.min(1, x));
const opacity = (amount, step = 1) =>
  Math.min(255, Math.round((amount * 255) / step) * step);

for (let i = 0; i < pixels; i++) {
  const d = (2 * fiber[i * info.channels]) / 255 - 1;
  const o = i * 4;

  const s = clamp(d * SKY_STRENGTH);
  if (s < 0) {
    skyGrain.set([0, 0, 0, opacity(-s, SKY_DARK_STEP)], o);
  } else {
    skyGrain.set(
      [255, 255, 255, opacity(s * skyLightOpacity * SKY_HIGHLIGHTS)],
      o,
    );
  }

  const p = clamp(d * PAPER_STRENGTH);
  if (p > 0) {
    paperGrain.set([255, 255, 255, opacity(p, PAPER_STEP)], o);
  } else {
    paperGrain.set([...paperShade, opacity(-p, PAPER_STEP)], o);
  }
}

for (const [name, buffer] of [
  ["grain-dark.webp", skyGrain],
  ["grain-light.webp", paperGrain],
]) {
  const image = await sharp(buffer, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
  writeFileSync(new URL(name, textures), image);
  console.log(`${name}: ${Math.round(image.length / 1024)} KB`);
}

// sharp draws sky.svg with librsvg, which doesn't make the noise repeat
// exactly, so a tile drawn at its own size shows a faint line where it meets
// the next one. Instead the haze is drawn larger than the tile and faded over
// its own edges. The haze's clouds are much larger than the fade, so it can't
// be seen. The mottle's blotches are smaller, so in the middle of the fade
// two sets of them overlap and each is fainter, but the mottle is too faint
// for that to show.
const HAZE_FADE = 160;

const skySvg = readFileSync(new URL("sky.svg", textures), "utf8");
const svgTag = skySvg.match(/<svg[^>]*>/)[0];
// Enlarging the drawing's width and height shows more of the noise only while
// sky.svg has no viewBox; with one, the noise would be stretched instead.
if (svgTag.includes("viewBox")) {
  throw new Error("sky.svg must not have a viewBox");
}
const tile = Number(svgTag.match(/\swidth="(\d+)"/)[1]);
const drawn = tile + HAZE_FADE;
const largeHaze = await sharp(
  Buffer.from(
    skySvg.replace(
      svgTag,
      svgTag
        .replace(/\swidth="\d+"/, ` width="${drawn}"`)
        .replace(/\sheight="\d+"/, ` height="${drawn}"`),
    ),
  ),
)
  .ensureAlpha()
  .raw()
  .toBuffer();
const hazeImage = seamlessTile(largeHaze, drawn, tile);

const haze = await sharp(hazeImage, {
  raw: { width: tile, height: tile, channels: 4 },
})
  .webp({ lossless: true, effort: 6 })
  .toBuffer();
writeFileSync(new URL("sky.webp", textures), haze);
console.log(`sky.webp: ${Math.round(haze.length / 1024)} KB`);

const neutralHaze = await sharp(hazeImage, {
  raw: { width: tile, height: tile, channels: 4 },
})
  .grayscale()
  .webp({ lossless: true, effort: 6 })
  .toBuffer();
writeFileSync(new URL("sky-neutral.webp", textures), neutralHaze);
console.log(`sky-neutral.webp: ${Math.round(neutralHaze.length / 1024)} KB`);
