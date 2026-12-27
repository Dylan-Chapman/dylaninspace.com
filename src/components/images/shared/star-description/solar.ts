/** Compare a star's width and total light output with the Sun's. */
import { countInWords } from "@/utils/number-words";
import type { StarDetails } from "@/utils/stars";
import { SUN } from "./temperature";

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

/**
 * How a star's heat and width together explain how much light it gives off,
 * when it's much like the Sun, or plainly wider but no hotter.
 */
export function explainLight(
  { temperature, solar }: StarDetails,
  asHotAsTheSun = false,
) {
  if (!solar || !temperature) return undefined;
  const { radius, luminosity } = solar;
  if (
    asHotAsTheSun &&
    Math.abs(temperature - SUN) <= 150 &&
    Math.abs(radius - 1) <= 0.1 &&
    Math.abs(luminosity - 1) <= 0.15
  )
    return {
      rule: "Like the Sun",
      text: "By Gaia’s estimates, it closely resembles the Sun in temperature, size and the light it gives off.",
    };
  const cooler = temperature <= COOLER;
  if (!cooler && !asHotAsTheSun) return undefined;
  if (radius >= 1.75 && luminosity >= 3) {
    const heat = cooler ? "cooler than" : "about as hot as";
    return {
      rule: cooler ? "Cooler but brighter" : "As hot but brighter",
      text: `Its surface is ${heat} the Sun’s, but Gaia estimates it’s ${ratio(radius)} as wide, so it gives off ${ratio(luminosity)} as much light.`,
    };
  }
  if (cooler && radius >= 1.05 && luminosity >= 0.8 && luminosity < 1.25)
    return {
      rule: "As bright but cooler",
      text: `Gaia estimates it gives off about as much light as the Sun, but it’s ${ratio(radius)} as wide and has a cooler surface.`,
    };
}

export function compareWithSun({
  radius,
  luminosity,
}: NonNullable<StarDetails["solar"]>) {
  return `Gaia estimates it’s ${ratio(radius)} as wide as the Sun and gives off ${ratio(luminosity)} as much light.`;
}
