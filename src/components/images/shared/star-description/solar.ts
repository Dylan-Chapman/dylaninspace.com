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

export function compareWithSun({
  radius,
  luminosity,
}: NonNullable<StarDetails["solar"]>) {
  return `Gaia estimates it’s ${ratio(radius)} as wide as the Sun and gives off ${ratio(luminosity)} as much light.`;
}
