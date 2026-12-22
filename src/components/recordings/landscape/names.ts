/** Names a recording's moments in the sky above the landscape, each with a line down to its sound. */
import { onScreen, type Point } from "./camera";
import { isInRange } from "./frequency-range";
import type { Loudness } from "./loudness";
import { peakAfter } from "./moment-peak";
import { heightOf, LEFT_OUT_LIGHT, type Moment } from "./renderer";
import { stackedNames } from "./stacked-names";

// In pixels.
const EDGE_ROOM = 8;
const ABOVE_PEAKS = 14;

/**
 * Finds the names in the view. Returns how to place them, which says whether a
 * name has farther to go, and how to find the frequency of a moment's sound.
 */
export function landscapeNames(view: HTMLElement, loudness: Loudness) {
  const names = [...view.querySelectorAll<HTMLElement>("[data-at]")].map(
    (element) => ({
      element,
      text: element.querySelector<HTMLElement>("[data-name]")!,
      peak: standing(element, loudness),
      // How far the name is above the lowest place for one, once it shows.
      lift: undefined as number | undefined,
      leftward: false,
    }),
  );
  for (const { text } of names) {
    // The landscape around the name would turn.
    text.addEventListener("pointerdown", (event) => event.stopPropagation());
  }
  const tallest = Math.max(0, ...names.map(({ peak }) => peak.height));

  const frequencyAt = (at: number) =>
    names.find(({ element }) => Number(element.dataset.at) === at)?.peak
      .frequency;

  /** Moves each name a share of the way toward its new place in the stack. */
  function place(moment: Moment, share: number) {
    const { camera, size, edge, span, running, frequencies } = moment;
    const [width, height] = [view.clientWidth, view.clientHeight];
    const pixelsAt = ([x, y, z]: Point) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      return { x: at.left * width, y: at.top * height };
    };

    const shown = names.flatMap((name) => {
      const { peak, element, text } = name;
      const age = (edge - peak.time) / span;
      const light = isInRange(frequencies, peak.frequency) ? 1 : LEFT_OUT_LIGHT;
      const opacity =
        age < 0 || age > 1 ? 0 : light * (1 - running * fadeAt(age));
      element.style.opacity = String(opacity);
      element.style.visibility = opacity === 0 ? "hidden" : "visible";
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
      const roomOnLeft = tip.x - text.offsetWidth > EDGE_ROOM;
      const roomOnRight = tip.x + text.offsetWidth + EDGE_ROOM < width;
      // Once a name shows, it changes sides only if it has to, so it doesn't
      // hop across its line as the sound drifts.
      const keepsLeft = name.lift !== undefined && name.leftward && roomOnLeft;
      name.leftward = keepsLeft || !roomOnRight;
      const flag = {
        x: tip.x,
        width: text.offsetWidth,
        height: text.offsetHeight,
        leftward: name.leftward,
      };
      return [{ name, tip, flag }];
    });

    const lifts = stackedNames(shown.map(({ flag }) => flag));
    const stackHeight = Math.max(
      0,
      ...shown.map(({ flag }, i) => lifts[i] + flag.height),
    );
    const peaksEnd = Math.min(
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => pixelsAt([x, tallest, z]).y),
      ),
    );
    // Seen from above, the landscape reaches the top of the view, so the names
    // go over its edge.
    const lowest = Math.max(stackHeight + EDGE_ROOM, peaksEnd - ABOVE_PEAKS);

    let moving = false;
    shown.forEach(({ name, tip, flag }, i) => {
      const from = name.lift ?? lifts[i];
      const left = lifts[i] - from;
      name.lift = Math.abs(left) < 0.5 ? lifts[i] : from + left * share;
      moving ||= name.lift !== lifts[i];
      const top = lowest - name.lift - flag.height;
      name.element.toggleAttribute("data-leftward", flag.leftward);
      name.element.style.left = `${tip.x}px`;
      name.element.style.top = `${top}px`;
      name.element.style.height = `${Math.max(flag.height, tip.y - top)}px`;
    });

    return moving;
  }

  return { place, frequencyAt };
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
  return { time, frequency, height: heightOf(loud) };
}
