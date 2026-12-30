/** Draws the mist behind a recording's landscape: an overcast sky with banks of mist lying low in it. */
import { r2, random, seedFrom } from "@/utils/random";
import { NIGHT_DARKEST } from "@/utils/site-colors";
import { stop } from "./gradient-stop";
import { SOFT_SKY_SIZE } from "./soft-sky-size";

const { width, height } = SOFT_SKY_SIZE;

function banks() {
  const { range } = random(seedFrom("mist banks"));
  return Array.from({ length: 22 }, () => {
    const x = range(0, 1) * width;
    const y = range(0.24, 0.62) * height;
    const [rx, ry] = [range(400, 950), range(35, 110)];
    return `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="url(#bank)"/>`;
  }).join("\n");
}

export function mistSky() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<defs>
<linearGradient id="sky" x2="0" y2="1">${stop(0, "#1e2b33")}${stop(0.2, "#34474c")}${stop(0.42, "#71837f")}${stop(0.56, "#6a7b77")}${stop(0.78, "#2f3f42")}${stop(1, NIGHT_DARKEST)}</linearGradient>
<radialGradient id="bank">${stop(0, "#b9c4ba", 0.22)}${stop(1, "#b9c4ba", 0)}</radialGradient>
</defs>
<rect width="100%" height="100%" fill="url(#sky)"/>
${banks()}
</svg>`;
}
