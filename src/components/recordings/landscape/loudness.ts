/** How loud each frequency of a recording is through time, read from its spectrogram. */

/** Loudness from 0 to 255 in a grid, row by row from the highest frequency down, with time across. */
export interface Loudness {
  columns: number;
  rows: number;
  columnsPerSecond: number;
  values: Uint8Array;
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
 * The loudest each frequency gets around each of the landscape's own columns,
 * `step` seconds apart, so a sound shorter than the time between two still
 * stands at its full height on the nearer one.
 */
export function loudestAtColumns(
  { columns: measured, rows, columnsPerSecond, values }: Loudness,
  step: number,
) {
  const perColumn = step * columnsPerSecond;
  const columns = Math.ceil(measured / perColumn) + 1;
  const loudest = new Uint8Array(columns * rows);
  for (let column = 0; column < columns; column++) {
    const from = Math.max(0, Math.floor((column - 0.5) * perColumn));
    const to = Math.min(measured, Math.ceil((column + 0.5) * perColumn));
    for (let row = 0; row < rows; row++) {
      let most = 0;
      for (let i = from; i < to; i++) {
        most = Math.max(most, values[row * measured + i]);
      }
      loudest[row * columns + column] = most;
    }
  }
  return { columns, rows, values: loudest };
}
