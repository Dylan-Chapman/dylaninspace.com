/** Compare a star's width and total light output with the Sun's. */
import { countInWords } from "@/utils/number-words";
import type { StarDetails } from "@/utils/stars";

function ratio(value: number) {
  if (value < 0.01) return "less than 1%";
  if (value < 0.95) {
    if (value >= 0.45 && value < 0.55) return "half";
    const step = value < 0.1 ? 1 : value < 0.45 ? 5 : 10;
    return Math.max(1, Math.round((value * 100) / step) * step) + "%";
  }
  if (value < 1.05) return "about";
  if (value < 1.75) return Math.round(value * 10) / 10 + " times";
  if (value < 2.25) return "twice";
  if (value < 4.75) return countInWords(Math.round(value * 2) / 2) + " times";
  const step = value >= 100 ? 10 : 1;
  return countInWords(Math.round(value / step) * step) + " times";
}

// A star this cool, in kelvin, is plainly cooler than the Sun, allowing for
// how far off Gaia can be.
const COOLER = 5300;

/** How a star with a cooler surface than the Sun's gives off much more light, by being so wide. */
export function compareGiantWithSun({ temperature, solar }: StarDetails) {
  if (!solar || !temperature || temperature > COOLER) return undefined;
  if (solar.radius < 2 || solar.luminosity < 3) return undefined;
  return `Its surface is cooler than the Sun’s, but Gaia estimates it’s ${ratio(solar.radius)} as wide, so it gives off ${ratio(solar.luminosity)} as much light.`;
}

export function compareWithSun({
  radius,
  luminosity,
}: NonNullable<StarDetails["solar"]>) {
  return `Gaia estimates it’s ${ratio(radius)} as wide as the Sun and gives off ${ratio(luminosity)} as much light.`;
}
