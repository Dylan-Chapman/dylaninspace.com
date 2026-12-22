/** Keeps the names of a recording's moments over the sounds they name, and the pitch labels at the landscape's front edge. */
import { onScreen, type HalfSize } from "./camera";
import { heightOf, type Moment } from "./renderer";

// In pixels.
const EDGE_ROOM = 8;

/** Finds the names and labels in the view, and returns how to place them. */
export function landscapeNames(
  view: HTMLElement,
  spectrogram: ImageBitmap,
  seconds: number,
) {
  const names = [...view.querySelectorAll<HTMLElement>("[data-at]")].map(
    (element) => {
      const at = Number(element.dataset.at);
      return { element, at, ...peakAfter(spectrogram, seconds, at) };
    },
  );
  const low = view.querySelector<HTMLElement>("[data-low]")!;
  const high = view.querySelector<HTMLElement>("[data-high]")!;

  return function place(moment: Moment, turn: number) {
    const { camera, size, edge, span, running } = moment;
    for (const { element, at, pitch, height } of names) {
      const age = (edge - at) / span;
      const fading = running * Math.max(0, (age - 0.6) / 0.3);
      const inView = age >= 0 && age <= 1;
      element.style.opacity = String(inView ? Math.max(0, 1 - fading) : 0);
      placeAt(element, camera, size, [pitch * 2 - 1, height, 1 - 2 * age]);
    }
    hideOverlaps(names.map(({ element }) => element));

    placeAt(low, camera, size, [-1, 0, 1.06]);
    placeAt(high, camera, size, [1, 0, 1.06]);
    // Seen from the front, the high end's label stops where the edge does. Seen
    // from the side, it starts there, clear of the drawing.
    keepInside(low, 0);
    keepInside(high, Math.max(0, Math.cos(turn)));
  };
}

function placeAt(
  element: HTMLElement,
  camera: Float32Array,
  size: HalfSize,
  [x, y, z]: [number, number, number],
) {
  const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
  element.style.left = `${at.left * 100}%`;
  element.style.top = `${at.top * 100}%`;
}

/** Moves a label left by a share of its own width, or by more if it would be cut off at the view's right edge. */
function keepInside(label: HTMLElement, share: number) {
  const past =
    label.offsetLeft +
    label.offsetWidth +
    EDGE_ROOM -
    label.offsetParent!.clientWidth;
  label.style.translate = `${-Math.max(share * label.offsetWidth, past)}px`;
}

/** The pitch and loudness, from 0 to 1, of the loudest sound just after a time, leaving out the wind at the bottom. */
function peakAfter(spectrogram: ImageBitmap, seconds: number, time: number) {
  const [columns, rows] = [24, 80];
  const pen = new OffscreenCanvas(columns, rows).getContext("2d")!;
  const perSecond = spectrogram.width / seconds;
  pen.drawImage(
    spectrogram,
    time * perSecond,
    0,
    1.2 * perSecond,
    spectrogram.height,
    0,
    0,
    columns,
    rows,
  );
  const { data } = pen.getImageData(0, 0, columns, rows);
  let most = 0;
  let row = 0;
  for (let i = 0; i < columns * rows * 0.88; i++) {
    if (data[i * 4 + 3] <= most) continue;
    most = data[i * 4 + 3];
    row = Math.floor(i / columns);
  }
  return { pitch: 1 - row / rows, height: heightOf(most / 255) };
}

/** Hides each name that would print over a later one. */
function hideOverlaps(names: HTMLElement[]) {
  const shown: DOMRect[] = [];
  for (const name of names.toReversed()) {
    if (name.style.opacity === "0") continue;
    const box = name.getBoundingClientRect();
    const covered = shown.some(
      (other) =>
        box.left < other.right &&
        box.right > other.left &&
        box.top < other.bottom &&
        box.bottom > other.top,
    );
    if (covered) name.style.opacity = "0";
    else shown.push(box);
  }
}
