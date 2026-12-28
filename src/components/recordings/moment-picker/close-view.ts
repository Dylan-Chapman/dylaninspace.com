/** Draws a few seconds of a recording's spectrogram, with its marked moments, for the moment picker. */
import { heightOfFrequency } from "@/utils/frequency-scale";
import type { PickedMoment } from "./picked-moments";

const MARKED_HERTZ = [500, 1000, 2000, 4000, 8000];
const DOT_RADIUS = 4;

export interface CloseView {
  /** The time at the left, and how many seconds are in view. */
  start: number;
  span: number;
  playing: number;
  /** In order, so each has the number it has in the card. */
  moments: PickedMoment[];
  /** Where a click would mark. */
  pointed?: PickedMoment;
}

/** Returns how to draw a view. */
export function closeView(
  canvas: HTMLCanvasElement,
  spectrogram: ImageBitmap,
  seconds: number,
) {
  const pen = canvas.getContext("2d")!;
  const theme = getComputedStyle(canvas);
  const { color: ink, fontFamily } = theme;
  const accent = theme.getPropertyValue("--accent");
  const night = theme.getPropertyValue("--color-night-950");

  return ({ start, span, playing, moments, pointed }: CloseView) => {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = width * devicePixelRatio;
    canvas.height = height * devicePixelRatio;
    pen.scale(devicePixelRatio, devicePixelRatio);
    pen.font = `12px ${fontFamily}`;
    const xOf = (time: number) => ((time - start) / span) * width;
    const yOf = (hertz: number) => (1 - heightOfFrequency(hertz)) * height;

    // Its loudness is its opacity, so filling only where it is gives it the ink's color.
    const columnsPerSecond = spectrogram.width / seconds;
    pen.drawImage(
      spectrogram,
      start * columnsPerSecond,
      0,
      span * columnsPerSecond,
      spectrogram.height,
      0,
      0,
      width,
      height,
    );
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = ink;
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "source-over";

    for (const hertz of MARKED_HERTZ) {
      pen.globalAlpha = 0.15;
      pen.fillRect(0, yOf(hertz), width, 1);
      pen.globalAlpha = 0.7;
      pen.fillText(`${hertz} Hz`, 4, yOf(hertz) - 4);
    }
    pen.globalAlpha = 1;
    pen.fillStyle = pen.strokeStyle = accent;
    pen.fillRect(xOf(playing), 0, 1, height);

    moments.forEach(({ at, frequency }, i) => {
      dot(xOf(at), yOf(frequency));
      pen.fill();
      name(String(i + 1), xOf(at), yOf(frequency));
    });
    if (pointed) {
      const { at, frequency } = pointed;
      dot(xOf(at), yOf(frequency));
      pen.stroke();
      name(`${at.toFixed(2)} s, ${frequency} Hz`, xOf(at), yOf(frequency));
    }

    function dot(x: number, y: number) {
      pen.beginPath();
      pen.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
    }
    function name(text: string, x: number, y: number) {
      const isNearRight = x + pen.measureText(text).width + 12 > width;
      pen.textAlign = isNearRight ? "right" : "left";
      const left = x + (isNearRight ? -8 : 8);
      const top = Math.max(12, y - 6);
      // Sets it off from the sound behind it.
      pen.lineWidth = 3;
      pen.strokeStyle = night;
      pen.strokeText(text, left, top);
      pen.fillText(text, left, top);
      pen.lineWidth = 1;
      pen.strokeStyle = accent;
      pen.textAlign = "left";
    }
  };
}
