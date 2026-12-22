/** Names a recording's moments in the sky above the landscape, each with a line down to its sound, and labels the pitches at the front edge. */
import { onScreen, type Point } from "./camera";
import { heightOf, type Moment } from "./renderer";
import { stackedNames } from "./stacked-names";

// In pixels.
const EDGE_ROOM = 8;
const ABOVE_PEAKS = 14;
// How far a name moves in each frame toward a new place in the stack.
const GLIDE_SHARE = 0.12;

/** Finds the names and labels in the view, and returns how to place them. That says whether a name has farther to go. */
export function landscapeNames(
  view: HTMLElement,
  spectrogram: ImageBitmap,
  seconds: number,
) {
  const names = [...view.querySelectorAll<HTMLElement>("[data-at]")].map(
    (element) => ({
      element,
      text: element.querySelector<HTMLElement>("[data-name]")!,
      peak: peakAfter(spectrogram, seconds, Number(element.dataset.at)),
      // How far the name is above the lowest place for one, once it shows.
      lift: undefined as number | undefined,
      leftward: false,
    }),
  );
  const tallest = Math.max(0, ...names.map(({ peak }) => peak.height));
  const low = view.querySelector<HTMLElement>("[data-low]")!;
  const high = view.querySelector<HTMLElement>("[data-high]")!;

  return function place(moment: Moment, turn: number, glides: boolean) {
    const { camera, size, edge, span, running } = moment;
    const [width, height] = [view.clientWidth, view.clientHeight];
    const pixelsAt = ([x, y, z]: Point) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      return { x: at.left * width, y: at.top * height };
    };

    const shown = names.flatMap((name) => {
      const { peak, element, text } = name;
      const age = (edge - peak.time) / span;
      const opacity = age < 0 || age > 1 ? 0 : 1 - running * fadeAt(age);
      element.style.opacity = String(opacity);
      if (opacity === 0) {
        name.lift = undefined;
        return [];
      }
      const rise = 1 - running * (1 - Math.min(1, (edge - peak.time) / 0.25));
      const tip = pixelsAt([
        peak.pitch * 2 - 1,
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
      const from = glides ? (name.lift ?? lifts[i]) : lifts[i];
      const left = lifts[i] - from;
      name.lift = Math.abs(left) < 0.5 ? lifts[i] : from + left * GLIDE_SHARE;
      moving ||= name.lift !== lifts[i];
      const top = lowest - name.lift - flag.height;
      name.element.toggleAttribute("data-leftward", flag.leftward);
      name.element.style.left = `${tip.x}px`;
      name.element.style.top = `${top}px`;
      name.element.style.height = `${Math.max(flag.height, tip.y - top)}px`;
    });

    for (const [label, x] of [
      [low, -1],
      [high, 1],
    ] as const) {
      const at = pixelsAt([x, 0, 1.06]);
      label.style.left = `${at.x}px`;
      label.style.top = `${at.y}px`;
    }
    // Seen from the front, the high end's label stops where the edge does. Seen
    // from the side, it starts there, clear of the drawing.
    keepInside(low, 0);
    keepInside(high, Math.max(0, Math.cos(turn)));
    return moving;
  };
}

/** How far a name has faded, from 0 to 1, as its sound drifts away. */
const fadeAt = (age: number) => Math.min(1, Math.max(0, (age - 0.6) / 0.3));

/** Moves a label left by a share of its own width, or by more if it would be cut off at the view's right edge. */
function keepInside(label: HTMLElement, share: number) {
  const past =
    label.offsetLeft +
    label.offsetWidth +
    EDGE_ROOM -
    label.offsetParent!.clientWidth;
  label.style.translate = `${-Math.max(share * label.offsetWidth, past)}px`;
}

const SEARCHED_SECONDS = 1.2;
// Leaves out the wind at the bottom.
const SEARCHED_PITCHES = 0.88;

/** When the loudest sound just after a time is, and its pitch and height in the landscape, from 0 to 1. */
function peakAfter(spectrogram: ImageBitmap, seconds: number, time: number) {
  // Half as fine as the spectrogram, as the landscape reads it.
  const perSecond = spectrogram.width / seconds / 2;
  const columns = Math.ceil(SEARCHED_SECONDS * perSecond);
  const rows = Math.ceil(spectrogram.height / 2);
  const pen = new OffscreenCanvas(columns, rows).getContext("2d")!;
  pen.drawImage(
    spectrogram,
    time * perSecond * 2,
    0,
    columns * 2,
    spectrogram.height,
    0,
    0,
    columns,
    rows,
  );
  const { data } = pen.getImageData(0, 0, columns, rows);
  const searched = columns * Math.floor(rows * SEARCHED_PITCHES);
  let loudest = 0;
  for (let i = 0; i < searched; i++) {
    if (data[i * 4 + 3] > data[loudest * 4 + 3]) loudest = i;
  }
  return {
    time: time + (loudest % columns) / perSecond,
    pitch: 1 - Math.floor(loudest / columns) / rows,
    height: heightOf(data[loudest * 4 + 3] / 255),
  };
}
