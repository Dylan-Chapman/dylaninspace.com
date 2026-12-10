/** The scale of distance from Earth under the stage, its slider, and a chosen star's range. */
import { between, scaleSpacing, type ScaleLayout } from "./scale-spacing";
import { roughly, LIGHT_YEARS } from "./star-description/distance";
import { NEAR_EARTH, type Travel } from "./travel";

// A range that goes on past the scale's end is drawn at least this long, so it
// still shows as a short band fading out toward that end.
const SHORTEST_RANGE = 0.04;
// The part of a star's range behind the photograph is drawn this strongly,
// as faint as the dashes behind it are over the photograph.
const BEHIND = 0.35;
// How long the scale takes to zoom out as the reader leaves the stars on the
// way to a galaxy, or back in as they return, in milliseconds: about as long
// as one turn of the wheel glides for.
const ZOOM_MS = 800;
// The break after the stars fades only over this last part of the zoom out,
// so the eye can follow it toward Earth as the stars' part shrinks.
const BREAK_FADES_FROM = 0.25;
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
  const { alongAt, lightYearsFromEarth } = travel;
  const { furthest, even, amongStars, zoomsIn } = scaleSpacing(nebula, travel);
  const gap = scale.querySelector<HTMLElement>("[data-scale-break]")!;
  const starsLabel = scale.querySelector<HTMLElement>("[data-scale-stars]")!;
  const spaceLabel = scale.querySelector<HTMLElement>("[data-scale-space]")!;
  const band = range.querySelector<HTMLElement>("[data-star-band]")!;
  const likelyRing = range.querySelector<HTMLElement>("[data-star-likely]")!;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const labeled = amongStars.breaks > 0;
  scale.closest("label")?.toggleAttribute("data-labeled", labeled);

  // Where the reader wants to be and is shown, in light-years, and the
  // chosen star's range.
  let wanted = 0;
  let shown = 0;
  let star: Range | undefined;
  // How far the scale has zoomed out from the stars, from 0 to 1, and
  // whether it's zooming out or in. It waits while the reader holds the
  // slider, so the slider doesn't move under the pointer.
  let zoom = 0;
  let zoomingOut: boolean | undefined;
  let sliding = false;
  let frame = 0;
  let last = 0;

  // Eased, and read as on the layout the zoom is heading for, which is the
  // only one once it stops.
  const layout = () => {
    const out = zoom * zoom * (3 - 2 * zoom);
    return zoomingOut
      ? between(amongStars, even, out)
      : between(even, amongStars, 1 - out);
  };

  function zoomFor(lightYears: number) {
    const out = !zoomsIn(lightYears);
    if (out === zoomingOut) return;
    const first = zoomingOut === undefined;
    zoomingOut = out;
    if (first || reducedMotion.matches) {
      zoom = out ? 1 : 0;
      layOut();
    } else if (!frame) {
      last = 0;
      frame = requestAnimationFrame(zoomStep);
    }
  }

  function zoomStep(now: number) {
    frame = 0;
    const most = (last ? now - last : 16) / ZOOM_MS;
    last = now;
    zoom = zoomingOut ? Math.min(1, zoom + most) : Math.max(0, zoom - most);
    layOut();
    if (zoom !== (zoomingOut ? 1 : 0)) frame = requestAnimationFrame(zoomStep);
  }

  function layOut() {
    const { reach, photograph } = layout();
    scale.style.setProperty("--reach", String(reach));
    scale.style.setProperty("--photograph", String(photograph));
    placeThumb();
    placeRange();
  }

  function placeThumb() {
    const { at, reach } = layout();
    slider.value = String(at(wanted) / reach);
    placeBreak();
  }

  // The break hides under the thumb. The stars' label stays under the
  // middle of their part of the scale until that part is too narrow for it,
  // then under its start. The space past them is labeled under the middle of
  // the rest. Both hide while a chosen star's range is drawn under the scale.
  function placeBreak() {
    const { at, starsEnd, breaks } = layout();
    const strength = Math.min(1, breaks / BREAK_FADES_FROM);
    const width = gap.parentElement!.clientWidth;
    const covered = Math.abs(at(wanted) - starsEnd) * width < THUMB_COVERS;
    gap.hidden = strength === 0;
    gap.style.left = `${starsEnd * 100}%`;
    gap.style.opacity = String(covered ? 0 : strength);
    starsLabel.hidden = !labeled || star !== undefined;
    starsLabel.style.left = `max(0px, ${middleOf(0, starsEnd, starsLabel)})`;
    spaceLabel.hidden = starsLabel.hidden;
    spaceLabel.style.left = middleOf(starsEnd, 1, spaceLabel);
  }

  // Where a label goes to sit under the middle of a part of the scale.
  const middleOf = (from: number, to: number, label: HTMLElement) =>
    `calc(${(from + to) * 50}% - ${label.offsetWidth / 2}px)`;

  function placeRange(on: ScaleLayout = layout()) {
    range.hidden = !star;
    if (!star) return;
    const { at, photograph } = on;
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
    () => {
      const { lightYearsAt, reach } = layout();
      onSlide(alongAt(lightYearsAt(Number(slider.value) * reach)));
    },
    { signal },
  );
  slider.addEventListener("pointerdown", () => (sliding = true), { signal });
  for (const type of ["pointerup", "pointercancel"]) {
    slider.addEventListener(
      type,
      () => {
        sliding = false;
        zoomFor(shown);
      },
      { signal },
    );
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  layOut();

  return {
    /** Moves the slider to a point along the way. */
    goingTo(along: number) {
      wanted = lightYearsFromEarth(along);
      placeThumb();
    },

    /** Says how far from Earth the reader is, and zooms the scale to match. */
    showDistance(lightYears: number) {
      shown = lightYears;
      if (!sliding) zoomFor(lightYears);
      label.textContent =
        lightYears < NEAR_EARTH
          ? "You’re at Earth"
          : `You’re ${lightYearsInWords(lightYears)} ${LIGHT_YEARS} from Earth`;
      // The labels under the scale are hidden from screen readers, so the
      // slider's value says which part of the scale the reader is in.
      const part =
        !labeled || lightYears < NEAR_EARTH
          ? ""
          : zoomsIn(lightYears)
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
