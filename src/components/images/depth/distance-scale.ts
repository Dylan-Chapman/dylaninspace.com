/** The scale of distance from Earth under the stage, its slider, and a chosen star's range. */
import { scaleSpacing } from "./scale-spacing";
import { roughly, LIGHT_YEARS } from "./star-description/distance";
import { NEAR_EARTH, type Travel } from "./travel";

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
  travel: Travel,
  {
    onSlide,
    signal,
  }: { onSlide: (along: number) => void; signal: AbortSignal },
) {
  const { alongAt, lightYearsFromEarth } = travel;
  const spacing = scaleSpacing(nebula, travel);
  const { furthest, at, photograph, reach, starsEnd } = spacing;
  scale.style.setProperty("--reach", String(reach));
  scale.style.setProperty("--photograph", String(photograph));
  const gap = scale.querySelector<HTMLElement>("[data-scale-break]")!;
  gap.hidden = starsEnd === undefined;
  gap.style.left = `${(starsEnd ?? 0) * 100}%`;
  const band = range.querySelector<HTMLElement>("[data-star-band]")!;
  const likelyRing = range.querySelector<HTMLElement>("[data-star-likely]")!;

  // Unlike scrolling, the slider moves in even steps of light-years.
  slider.addEventListener(
    "input",
    () => onSlide(alongAt(spacing.lightYearsAt(Number(slider.value) * reach))),
    { signal },
  );

  return {
    /** Moves the slider to a point along the way. */
    goingTo(along: number) {
      slider.value = String(at(lightYearsFromEarth(along)) / reach);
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
      const end = Math.min(at(farthest), 1);
      const start = pastEnd
        ? Math.min(at(nearest), end - SHORTEST_RANGE)
        : at(nearest);
      band.style.left = `${start * 100}%`;
      band.style.right = `${(1 - end) * 100}%`;
      const behind = Math.max(0, (photograph - start) / (end - start || 1));
      const faint = `rgb(0 0 0 / ${BEHIND})`;
      const stops = [`#000 ${behind * 100}%`, `${faint} ${behind * 100}%`];
      if (pastEnd)
        stops.push(`${faint} ${Math.max(behind, 0.6) * 100}%`, "transparent");
      band.style.maskImage = `linear-gradient(to right, ${stops.join(", ")})`;
      likelyRing.hidden = likely > furthest;
      likelyRing.style.left = `${at(likely) * 100}%`;
    },
  };
}
