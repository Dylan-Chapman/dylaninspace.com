/** How loud each frequency of a recording is through time, read from its spectrogram. */

/** Loudness from 0 to 255 in a grid, row by row from the highest frequency down, with time across. */
export interface Loudness {
  columns: number;
  rows: number;
  columnsPerSecond: number;
  values: Uint8Array;
}

/** The spectrogram, or nothing if it can't be loaded. */
export async function loadSpectrogram(src: string) {
  try {
    const file = await fetch(src);
    return await createImageBitmap(await file.blob());
  } catch {
    return undefined;
  }
}

/** Reads the spectrogram's opacity, half as fine as it was drawn, which evens out its grain. */
export function readLoudness(
  spectrogram: ImageBitmap,
  seconds: number,
): Loudness {
  const columns = Math.ceil(spectrogram.width / 2);
  const rows = Math.ceil(spectrogram.height / 2);
  const pen = new OffscreenCanvas(columns, rows).getContext("2d")!;
  pen.drawImage(spectrogram, 0, 0, columns, rows);
  const { data } = pen.getImageData(0, 0, columns, rows);
  const values = new Uint8Array(columns * rows);
  for (let i = 0; i < values.length; i++) values[i] = data[i * 4 + 3];
  return { columns, rows, columnsPerSecond: columns / seconds, values };
}

/** The loudest each row of frequencies gets in the whole recording. */
export function loudestByRow({ columns, rows, values }: Loudness) {
  const loudest = new Uint8Array(rows);
  values.forEach((value, i) => {
    const row = Math.floor(i / columns);
    if (value > loudest[row]) loudest[row] = value;
  });
  return loudest;
}

/**
 * The loudest each frequency gets around each of the times the landscape is
 * drawn from, its lines, so a sound shorter than the space between two still
 * stands at its full height on the nearer one. Lines are `step` seconds apart.
 */
export function loudestAtLines(
  { columns, rows, columnsPerSecond, values }: Loudness,
  step: number,
) {
  const perLine = step * columnsPerSecond;
  const lines = Math.ceil(columns / perLine) + 1;
  const loudest = new Uint8Array(lines * rows);
  for (let line = 0; line < lines; line++) {
    const from = Math.max(0, Math.floor((line - 0.5) * perLine));
    const to = Math.min(columns, Math.ceil((line + 0.5) * perLine));
    for (let row = 0; row < rows; row++) {
      let most = 0;
      for (let column = from; column < to; column++) {
        most = Math.max(most, values[row * columns + column]);
      }
      loudest[row * lines + line] = most;
    }
  }
  return { lines, rows, values: loudest };
}
