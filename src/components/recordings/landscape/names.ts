/** Names a recording's moments in the sky above the landscape as it moves, each with a line down to its sound. */
import { onScreen, type Point } from "./camera";
import { isInRange } from "./frequency-range";
import type { Loudness } from "./loudness";
import { peakAfter } from "./moment-peak";
import { LEFT_OUT_LIGHT, type Moment } from "./renderer";
import { namesIn, standNames } from "./standing-names";
import { endsAt, heightOf } from "./surface";

/**
 * Finds the names in the view. Returns how to place them, which says whether a
 * name has farther to go, and how to find the frequency of a moment's sound.
 */
export function landscapeNames(view: HTMLElement, loudness: Loudness) {
  const names = namesIn(view).map((name) => ({
    name,
    peak: standing(name.element, loudness),
  }));
  for (const { name } of names) {
    // The landscape around the name would turn.
    name.text.addEventListener("pointerdown", (event) =>
      event.stopPropagation(),
    );
  }
  const tallest = Math.max(0, ...names.map(({ peak }) => peak.height));

  const frequencyAt = (at: number) =>
    names.find(({ name }) => Number(name.element.dataset.at) === at)?.peak
      .frequency;

  /** Moves each name a share of the way toward its new place in the stack. */
  function place(moment: Moment, share: number) {
    const { camera, size, edge, span, running, frequencies } = moment;
    const [width, height] = [view.clientWidth, view.clientHeight];
    const pixelsAt = ([x, y, z]: Point) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      return { x: at.left * width, y: at.top * height };
    };

    const shown = names.flatMap(({ name, peak }) => {
      const age = (edge - peak.time) / span;
      const light = isInRange(frequencies, peak.frequency) ? 1 : LEFT_OUT_LIGHT;
      const opacity =
        age < 0 || age > 1 ? 0 : light * (1 - running * fadeAt(age));
      name.element.style.opacity = String(opacity);
      name.element.style.visibility = opacity === 0 ? "hidden" : "visible";
      if (opacity === 0) {
        name.lift = undefined;
        return [];
      }
      const rise = 1 - running * (1 - Math.min(1, (edge - peak.time) / 0.25));
      const tip = pixelsAt([
        peak.frequency * 2 - 1,
        peak.height * rise,
        1 - 2 * age,
      ]);
      return [{ name, tip }];
    });

    const peaksEnd = Math.min(
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => pixelsAt([x, tallest, z]).y),
      ),
    );
    return standNames(shown, { width, peaksEnd, share });
  }

  return { any: names.length > 0, place, frequencyAt };
}

/** How far a name has faded, from 0 to 1, as its sound drifts away. */
const fadeAt = (age: number) => Math.min(1, Math.max(0, (age - 0.6) / 0.3));

/** Where the sound a name points to stands in the landscape, from the time and frequency the name was given. */
function standing({ dataset }: HTMLElement, loudness: Loudness) {
  const {
    time,
    frequency,
    loudness: loud,
  } = peakAfter(
    loudness,
    Number(dataset.at),
    dataset.near ? Number(dataset.near) : undefined,
  );
  return { time, frequency, height: heightOf(loud) * endsAt(frequency) };
}
