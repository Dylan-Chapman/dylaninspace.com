/** The scale of distance from Earth under the stage, its slider, and a chosen star's range. */
import { roughly, LIGHT_YEARS } from "./star-description/distance";
import { NEAR_EARTH, type Travel } from "./travel";

// How far along the scale the photograph is, so the scale runs a little past it.
const PHOTOGRAPH_ON_SCALE = 0.8;
// A range that goes on past the scale's end is drawn at least this long, so it
// still shows as a short band fading out toward that end.
const SHORTEST_RANGE = 0.04;
// The part of a star's range behind the photograph is drawn this strongly,
// as faint as the dashes behind it are over the photograph.
const BEHIND = 0.35;

export function distanceScale(
  {
    slider,
    scale,
    distance: label,
    range,
  }: {
    slider: HTMLInputElement;
    scale: HTMLElement;
    distance: HTMLElement;
    range: HTMLElement;
  },
  nebula: number,
  { closest, alongAt, lightYearsFromEarth }: Travel,
  {
    onSlide,
    signal,
  }: { onSlide: (along: number) => void; signal: AbortSignal },
) {
  const furthest = nebula / PHOTOGRAPH_ON_SCALE;
  scale.style.setProperty("--reach", String(closest / furthest));
  scale.style.setProperty("--photograph", String(PHOTOGRAPH_ON_SCALE));
  const band = range.querySelector<HTMLElement>("[data-star-band]")!;
  const likelyRing = range.querySelector<HTMLElement>("[data-star-likely]")!;

  // Unlike scrolling, the slider moves in even steps of light-years.
  slider.addEventListener(
    "input",
    () => onSlide(alongAt(Number(slider.value) * closest)),
    { signal },
  );

  return {
    /** Moves the slider to a point along the way. */
    goingTo(along: number) {
      slider.value = String(lightYearsFromEarth(along) / closest);
    },

    /** Says how far from Earth the reader is. */
    showDistance(lightYears: number) {
      label.textContent =
        lightYears < NEAR_EARTH
          ? "You’re at Earth"
          : `You’re ${roughly(lightYears)} ${LIGHT_YEARS} from Earth`;
      slider.setAttribute("aria-valuetext", label.textContent);
    },

    /** Shows the range a star probably lies in, or hides it. */
    showRange(
      star: { nearest: number; likely: number; farthest: number } | undefined,
    ) {
      range.hidden = !star;
      if (!star) return;
      const { nearest, likely, farthest } = star;
      const pastEnd = farthest > furthest;
      const end = Math.min(farthest / furthest, 1);
      const start = pastEnd
        ? Math.min(nearest / furthest, end - SHORTEST_RANGE)
        : nearest / furthest;
      band.style.left = `${start * 100}%`;
      band.style.right = `${(1 - end) * 100}%`;
      const behind = Math.max(
        0,
        (PHOTOGRAPH_ON_SCALE - start) / (end - start || 1),
      );
      const faint = `rgb(0 0 0 / ${BEHIND})`;
      const stops = [`#000 ${behind * 100}%`, `${faint} ${behind * 100}%`];
      if (pastEnd)
        stops.push(`${faint} ${Math.max(behind, 0.6) * 100}%`, "transparent");
      band.style.maskImage = `linear-gradient(to right, ${stops.join(", ")})`;
      likelyRing.hidden = likely > furthest;
      likelyRing.style.left = `${(likely / furthest) * 100}%`;
    },
  };
}
