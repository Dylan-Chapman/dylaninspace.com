/** Names a recording's moments in the sky above the landscape as it moves, each once it's been heard and with a line down to its sound. */
import { heightOfFrequency } from "@/utils/frequency-scale";
import { onScreen, type Point } from "./camera";
import { isInRange } from "./frequency-range";
import { loudestByRow, type Loudness } from "./loudness";
import { loudestNear } from "./loudest-near";
import type { Moment } from "./renderer";
import { risenAt } from "./rise";
import type { Grid } from "./smoothing";
import { drawnLoudness } from "./sound-grid";
import { namesIn, standNames } from "./standing-names";
import { endsAt, heightOf, LEFT_OUT_LIGHT, tallestRidge } from "./surface";

/** How long after a sound its name has fully arrived. */
export const ARRIVAL_SECONDS = 1.2;
// A name fainter than this can't be seen, so it can't be chosen either.
const FAINTEST_NAME = 0.05;

// How far rounding can put a moment from the top of its sound.
const ROUNDING = { time: 0.03, frequency: 0.01 };

/**
 * Finds the names in the view. Returns how to place them, which says whether a
 * name has farther to go. Calls `passFocusOn` when the name that has focus is
 * about to be hidden.
 */
export function landscapeNames(
  view: HTMLElement,
  { loudness, rounded }: { loudness: Loudness; rounded: Grid },
  passFocusOn: () => void,
) {
  const names = namesIn(view).map((name) => ({
    name,
    peak: soundOf(name.element, loudness, rounded),
  }));
  for (const { name } of names) {
    // Otherwise the landscape around the name would turn too.
    name.text.addEventListener("pointerdown", (event) =>
      event.stopPropagation(),
    );
  }
  const tallest = tallestRidge(loudestByRow(loudness));

  /** Keeps a name that can't be seen from being chosen. */
  function leaveOut(text: HTMLElement) {
    // Keys pressed while nothing has focus don't reach the viewer.
    if (text === document.activeElement) passFocusOn();
    text.style.visibility = "hidden";
  }

  /**
   * Moves each name a share of the way toward its new place in the stack.
   * `shown` is how clearly to show them, from 0 to 1, and `heardUntil` is the
   * time the reader has heard up to, which goes on past the recording's end.
   */
  function place(
    moment: Moment,
    {
      share,
      shown,
      heardUntil,
    }: Record<"share" | "shown" | "heardUntil", number>,
  ) {
    const { camera, size, edge, span, running, frequencies } = moment;
    const [width, height] = [view.clientWidth, view.clientHeight];
    const pixelsAt = ([x, y, z]: Point) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      return { x: at.left * width, y: at.top * height };
    };

    const standing = names.flatMap(({ name, peak }) => {
      const age = (edge - peak.time) / span;
      const light = isInRange(frequencies, peak.frequency) ? 1 : LEFT_OUT_LIGHT;
      const heard = heardUntil - peak.time;
      const isOut = heard < 0 || age < 0 || age > 1;
      const opacity = isOut ? 0 : light * (1 - running * fadeAt(age));
      name.element.style.opacity = String(opacity * shown);
      if (opacity === 0) {
        leaveOut(name.text);
        name.element.style.visibility = "hidden";
        name.place = undefined;
        return [];
      }
      name.element.style.visibility = "visible";
      const grown = shareBetween(0.15, 0.7, heard);
      const named = shareBetween(0.5, ARRIVAL_SECONDS, heard);
      name.element.style.setProperty("--grown", String(grown));
      name.element.style.setProperty("--named", String(named));
      if (opacity * shown * named < FAINTEST_NAME) leaveOut(name.text);
      else name.text.style.visibility = "";
      const tip = pixelsAt([
        peak.frequency * 2 - 1,
        peak.height * risenAt(peak.time, moment),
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

  return { any: names.length > 0, place };
}

/** How far a value has gone from one end to the other, from 0 to 1. */
const shareBetween = (from: number, to: number, value: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** How far a name has faded, from 0 to 1, as its sound drifts away. */
const fadeAt = (age: number) => shareBetween(0.6, 0.9, age);

/** Where the top of a name's sound is, and how high it stands once it has risen. */
function soundOf({ dataset }: HTMLElement, loudness: Loudness, rounded: Grid) {
  const point = {
    time: Number(dataset.at),
    frequency: heightOfFrequency(Number(dataset.hertz)),
  };
  const top = loudestNear(loudness, point, ROUNDING);
  return {
    time: top.time,
    frequency: top.frequency,
    height: heightOf(drawnLoudness(rounded, top)) * endsAt(top.frequency),
  };
}
