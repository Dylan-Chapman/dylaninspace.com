/** Draws the dusk behind a recording's landscape: the last of the sunset, thin clouds it lights from below, and the first stars. */
import { r2, random, seedFrom } from "@/utils/random";
import { NIGHT_DARKEST, STARLIGHT } from "@/utils/site-colors";
import { stop } from "./gradient-stop";
import { starsIn } from "./stars";

/** In pixels. */
export const SOFT_SKY_SIZE = { width: 2880, height: 1440 };
const { width, height } = SOFT_SKY_SIZE;

/** Where the sun went down, to the left, where the light on the landscape comes from. */
const sunset = { x: 0.36 * width, y: 0.5 * height };

/** Thin banks of cloud, each a few soft wisps lying close together. */
function clouds() {
  const { range, int } = random(seedFrom("dusk clouds"));
  return Array.from({ length: 9 }, (_, bank) => {
    const x = ((bank + range(0.1, 0.9)) / 9) * width;
    const low = range(0, 1);
    const y = (0.2 + 0.24 * low) * height;
    const lit = low > 0.45 ? "lit-cloud" : "cloud";
    return Array.from({ length: int(4, 7) }, () => {
      const [cx, cy] = [x + range(-260, 260), y + range(-26, 26)];
      const [rx, ry] = [range(140, 380), range(12, 34)];
      return `<ellipse cx="${r2(cx)}" cy="${r2(cy)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="url(#${lit})"/>`;
    }).join("");
  }).join("\n");
}

export function duskSky() {
  const stars = starsIn(
    {
      width,
      height: 0.34 * height,
      count: 130,
      share: 0,
      band: { x: 0, y: 0, slope: 0, spread: 0 },
    },
    "dusk",
  ).map(
    ({ d, width: wide, opacity }) =>
      `<path d="${d}" stroke="${STARLIGHT}" stroke-linecap="round" stroke-width="${r2(wide * 1.6)}" opacity="${opacity}"/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<defs>
<linearGradient id="sky" x2="0" y2="1">${stop(0, "#1a2036")}${stop(0.2, "#262f4d")}${stop(0.36, "#4a4a68")}${stop(0.48, "#73586a")}${stop(0.62, "#4d4158")}${stop(0.8, "#262639")}${stop(1, NIGHT_DARKEST)}</linearGradient>
<radialGradient id="glow">${stop(0, "#e39a6e", 0.75)}${stop(0.35, "#cf7f63", 0.45)}${stop(0.7, "#a8637a", 0.14)}${stop(1, "#a8637a", 0)}</radialGradient>
<radialGradient id="cloud">${stop(0, "#8d7d95", 0.16)}${stop(1, "#8d7d95", 0)}</radialGradient>
<radialGradient id="lit-cloud">${stop(0, "#e9a585", 0.22)}${stop(0.5, "#d98b6f", 0.1)}${stop(1, "#d98b6f", 0)}</radialGradient>
<linearGradient id="star-fade" x2="0" y2="1">${stop(0, "#fff")}${stop(1, "#fff", 0)}</linearGradient>
<mask id="high"><rect width="100%" height="${0.34 * height}" fill="url(#star-fade)"/></mask>
</defs>
<rect width="100%" height="100%" fill="url(#sky)"/>
<ellipse cx="${sunset.x}" cy="${sunset.y}" rx="${0.62 * width}" ry="${0.27 * height}" fill="url(#glow)"/>
<g mask="url(#high)">${stars.join("\n")}</g>
${clouds()}
</svg>`;
}
