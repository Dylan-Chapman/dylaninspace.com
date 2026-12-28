/** Names a recording's moments in the sky above the landscape as it moves, each once it's been heard and with a line down to its sound. */
import { onScreen, type Point } from "./camera";
import { isInRange } from "./frequency-range";
import { loudestByRow, type Loudness } from "./loudness";
import { peakAfter } from "./moment-peak";
import { LEFT_OUT_LIGHT, type Moment } from "./renderer";
import { namesIn, standNames } from "./standing-names";
import { endsAt, heightOf, tallestRidge } from "./surface";

/**
 * Finds the names in the view. Returns how to place them, which says whether a
 * name has farther to go, and how to find the frequency of a moment's sound.
 * Calls `passFocusOn` when the name that has focus is about to be hidden.
 */
export function landscapeNames(
  view: HTMLElement,
  loudness: Loudness,
  passFocusOn: () => void,
) {
  const names = namesIn(view).map((name) => ({
    name,
    peak: soundOf(name.element, loudness),
  }));
  for (const { name } of names) {
    // The landscape around the name would turn.
    name.text.addEventListener("pointerdown", (event) =>
      event.stopPropagation(),
    );
  }
  const tallest = tallestRidge(loudestByRow(loudness));

  const frequencyAt = (at: number) =>
    names.find(({ name }) => Number(name.element.dataset.at) === at)?.peak
      .frequency;

  /**
   * Moves each name a share of the way toward its new place in the stack.
   * `shown` is how clearly to show them, from 0 to 1.
   */
  function place(
    moment: Moment,
    { share, shown }: { share: number; shown: number },
  ) {
    const { camera, size, edge, span, playing, running, frequencies } = moment;
    const [width, height] = [view.clientWidth, view.clientHeight];
    const pixelsAt = ([x, y, z]: Point) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      return { x: at.left * width, y: at.top * height };
    };

    const standing = names.flatMap(({ name, peak }) => {
      const age = (edge - peak.time) / span;
      const light = isInRange(frequencies, peak.frequency) ? 1 : LEFT_OUT_LIGHT;
      const heard = playing - peak.time;
      const isOut = heard < 0 || age < 0 || age > 1;
      const opacity = isOut ? 0 : light * (1 - running * fadeAt(age));
      name.element.style.opacity = String(opacity * shown);
      if (opacity === 0) {
        // Keys pressed while nothing has focus don't reach the viewer.
        if (name.text === document.activeElement) passFocusOn();
        name.element.style.visibility = "hidden";
        name.place = undefined;
        return [];
      }
      name.element.style.visibility = "visible";
      const grown = shareBetween(0.15, 0.7, heard);
      const named = shareBetween(0.5, 1.2, heard);
      name.element.style.setProperty("--grown", String(grown));
      name.element.style.setProperty("--named", String(named));
      const rise = 1 - running * (1 - shareBetween(0, 0.25, edge - peak.time));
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
    return standNames(standing, { width, peaksEnd, share });
  }

  return { any: names.length > 0, place, frequencyAt };
}

/** How far a value has gone from one end to the other, from 0 to 1. */
const shareBetween = (from: number, to: number, value: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** How far a name has faded, from 0 to 1, as its sound drifts away. */
const fadeAt = (age: number) => shareBetween(0.6, 0.9, age);

/** Where the sound a name points to stands in the landscape, from the time and frequency the name was given. */
function soundOf({ dataset }: HTMLElement, loudness: Loudness) {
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
