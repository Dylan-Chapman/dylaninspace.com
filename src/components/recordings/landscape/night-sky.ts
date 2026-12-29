/** Draws the night sky behind a recording's landscape: stars, and a soft stretch of the Milky Way. */
import { r2, random, seedFrom } from "@/utils/random";
import {
  DUSK,
  NIGHT_DARKEST,
  STARLIGHT,
  STARLIGHT_MUTED,
} from "@/utils/site-colors";
import { starsIn } from "./stars";

/** In pixels. */
export const NIGHT_SKY_SIZE = { width: 3840, height: 1600 };

const band = { x: NIGHT_SKY_SIZE.width / 2, y: 230, slope: -0.34, spread: 330 };

/** Uneven patches along the Milky Way, so it looks like clouds of stars and dust. */
function patches(name: string, count: number, breadth: number) {
  const { range } = random(seedFrom(name));
  const apart = NIGHT_SKY_SIZE.width / count;
  return Array.from({ length: count }, (_, i) => {
    const x = (i + range(0.1, 0.9)) * apart - NIGHT_SKY_SIZE.width / 2;
    const y = range(-0.25, 0.25) * band.spread;
    const [rx, ry] = [range(180, 420), range(0.5, 1) * breadth];
    return `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="url(#${name})"/>`;
  }).join("");
}

const stop = (offset: number, color: string, opacity: number) =>
  `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;

/** The night sky as an SVG, for making a picture of. A browser may draw all of it again in many frames, which takes too long to keep up with a drag. */
export function nightSky() {
  const { width, height } = NIGHT_SKY_SIZE;
  const angle = r2((Math.atan(band.slope) * 180) / Math.PI);
  const night = { width, height, count: 2400, share: 0.45, band };
  const stars = starsIn(night, "night").map(
    (kind) =>
      `<path d="${kind.d}" stroke="${STARLIGHT}" stroke-linecap="round" stroke-width="${kind.width}" opacity="${kind.opacity}"/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<defs>
<linearGradient id="milky-way" x2="0" y2="1">${stop(0, DUSK, 0)}${stop(0.5, DUSK, 0.13)}${stop(1, DUSK, 0)}</linearGradient>
<radialGradient id="star-cloud">${stop(0, STARLIGHT_MUTED, 0.13)}${stop(1, DUSK, 0)}</radialGradient>
<radialGradient id="star-dust">${stop(0, NIGHT_DARKEST, 0.5)}${stop(1, NIGHT_DARKEST, 0)}</radialGradient>
</defs>
<rect width="100%" height="100%" fill="${NIGHT_DARKEST}"/>
<g transform="translate(${band.x} ${band.y}) rotate(${angle})">
<rect x="${-width}" y="${-band.spread}" width="${2 * width}" height="${2 * band.spread}" fill="url(#milky-way)"/>
${patches("star-cloud", 16, 150)}${patches("star-dust", 12, 42)}
</g>
${stars.join("\n")}
</svg>`;
}
