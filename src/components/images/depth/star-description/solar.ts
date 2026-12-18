/** Compare a star's width and total light output with the Sun's. */
import type { StarDetails } from "@/utils/stars";

const NUMBERS: Record<number, string> = {
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
};
export const inWords = (n: number) => NUMBERS[n] ?? String(n);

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
  if (value < 4.75) return inWords(Math.round(value * 2) / 2) + " times";
  const step = value >= 100 ? 10 : 1;
  return inWords(Math.round(value / step) * step) + " times";
}

export function compareWithSun({
  radius,
  luminosity,
}: NonNullable<StarDetails["solar"]>) {
  return `Gaia estimates it’s ${ratio(radius)} as wide as the Sun and gives off ${ratio(luminosity)} as much light.`;
}
