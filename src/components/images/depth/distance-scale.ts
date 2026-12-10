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
// How close the thumb's middle comes to the break, in pixels, before it
// covers it: half the thumb and half the break.
const THUMB_COVERS = 15;

/** A distance from Earth written out, as "4,950", or past a million, "1.3 million". */
export function lightYearsInWords(lightYears: number) {
  if (lightYears < 1e6) return roughly(lightYears);
  // Always to a tenth, so the words keep their length while traveling.
  const millions = (lightYears / 1e6).toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${millions} million`;
}

interface Range {
  nearest: number;
  likely: number;
  farthest: number;
}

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
  const { alongAt, lightYearsFromEarth, starsPassed } = travel;
  const layout = scaleSpacing(nebula, travel);
  const { at, lightYearsAt, furthest, photograph, reach, starsEnd } = layout;
  const gap = scale.querySelector<HTMLElement>("[data-scale-break]")!;
  const starsLabel = scale.querySelector<HTMLElement>("[data-scale-stars]")!;
  const spaceLabel = scale.querySelector<HTMLElement>("[data-scale-space]")!;
  const band = range.querySelector<HTMLElement>("[data-star-band]")!;
  const likelyRing = range.querySelector<HTMLElement>("[data-star-likely]")!;
  const labeled = layout.breaks;
  scale.closest("label")?.toggleAttribute("data-labeled", labeled);

  // Where the reader wants to be, in light-years, and the chosen star's range.
  let wanted = 0;
  let star: Range | undefined;

  scale.style.setProperty("--reach", String(reach));
  scale.style.setProperty("--photograph", String(photograph));

  function placeThumb() {
    slider.value = String(at(wanted) / reach);
    placeBreak();
  }

  // The break hides under the thumb. Each part of the scale is labeled under
  // its middle, with the space's label kept on the scale and the stars'
  // label moved toward Earth to stay 2rem from it, so on a narrow screen the
  // two don't read as one phrase. Both hide while a chosen star's range is
  // drawn under the scale.
  function placeBreak() {
    const width = gap.parentElement!.clientWidth;
    const covered = Math.abs(at(wanted) - starsEnd) * width < THUMB_COVERS;
    gap.hidden = !layout.breaks;
    gap.style.left = `${starsEnd * 100}%`;
    gap.style.opacity = covered ? "0" : "1";
    starsLabel.hidden = !labeled || star !== undefined;
    spaceLabel.hidden = starsLabel.hidden;
    const starsWidth = starsLabel.offsetWidth;
    const spaceWidth = spaceLabel.offsetWidth;
    const spaceLeft = `min(${(starsEnd + 1) * 50}% - ${spaceWidth / 2}px, 100% - ${spaceWidth}px)`;
    spaceLabel.style.left = `calc(${spaceLeft})`;
    starsLabel.style.left = `max(0px, min(${starsEnd * 50}% - ${starsWidth / 2}px, ${spaceLeft} - 2rem - ${starsWidth}px))`;
  }

  function placeRange() {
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
  }

  // Unlike scrolling, the slider moves in even steps of light-years.
  slider.addEventListener(
    "input",
    () => onSlide(alongAt(lightYearsAt(Number(slider.value) * reach))),
    { signal },
  );
  placeThumb();

  return {
    /** Moves the slider to a point along the way. */
    goingTo(along: number) {
      wanted = lightYearsFromEarth(along);
      placeThumb();
    },

    /** Says how far from Earth the reader is. */
    showDistance(lightYears: number) {
      label.textContent =
        lightYears < NEAR_EARTH
          ? "You’re at Earth"
          : `You’re ${lightYearsInWords(lightYears)} ${LIGHT_YEARS} from Earth`;
      // The labels under the scale are hidden from screen readers, so the
      // slider's value says which part of the scale the reader is in.
      const part =
        !labeled || lightYears < NEAR_EARTH
          ? ""
          : lightYears < starsPassed
            ? ", among the Milky Way’s stars"
            : ", in intergalactic space";
      slider.setAttribute("aria-valuetext", label.textContent + part);
    },

    /** Shows the range a star probably lies in, or hides it. */
    showRange(chosen: Range | undefined) {
      star = chosen;
      placeRange();
      placeBreak();
    },
  };
}
