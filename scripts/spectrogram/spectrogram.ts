/** Measures how strong each frequency is through a recording, as a grid of time across and frequency up. */
import { frequencyAtHeight } from "../../src/utils/frequency-scale.ts";
import { powerSpectrum } from "./power-spectrum.ts";

// How many samples each measurement takes in. At 44.1 kHz that's about a
// twentieth of a second, short enough to separate a bird's notes and long
// enough to separate frequencies about 40 Hz apart.
const WINDOW = 2048;
// The most samples between one measurement and the next, so none are missed.
const LONGEST_STEP = WINDOW / 4;

export interface Grid {
  columns: number;
  rows: number;
  /** The power in each cell, row by row from the highest frequency down. */
  power: Float32Array;
}

export function spectrogram(
  samples: Float32Array,
  sampleRate: number,
  { columns, rows }: { columns: number; rows: number },
): Grid {
  const power = new Float32Array(columns * rows);
  const frequencies = Array.from({ length: rows }, (_, row) =>
    binsInRow(row, rows, sampleRate),
  );
  const columnLength = samples.length / columns;
  for (let column = 0; column < columns; column++) {
    const spectrum = averageSpectrum(
      samples,
      column * columnLength,
      columnLength,
    );
    for (let row = 0; row < rows; row++) {
      power[row * columns + column] = average(
        frequencies[row].map((bin) => between(spectrum, bin)),
      );
    }
  }
  return { columns, rows, power };
}

/** The average spectrum over a stretch of the recording, from measurements spread evenly across it. */
function averageSpectrum(samples: Float32Array, start: number, length: number) {
  const count = Math.max(1, Math.ceil(length / LONGEST_STEP));
  const total = new Float32Array(WINDOW / 2 + 1);
  for (let i = 0; i < count; i++) {
    const middle = start + ((i + 0.5) * length) / count;
    const spectrum = powerSpectrum(stretchAround(samples, middle));
    for (let bin = 0; bin < total.length; bin++) {
      total[bin] += spectrum[bin] / count;
    }
  }
  return total;
}

/** The samples a measurement takes in, with silence past the recording's ends. */
function stretchAround(samples: Float32Array, middle: number) {
  const start = Math.round(middle) - WINDOW / 2;
  const stretch = new Float32Array(WINDOW);
  stretch.set(
    samples.subarray(Math.max(0, start), Math.max(0, start + WINDOW)),
    Math.max(0, -start),
  );
  return stretch;
}

/**
 * The places in a spectrum to average for a row. A row near the bottom is
 * narrower than the space between two measured frequencies, so it takes one
 * place between them; a row near the top spans several.
 */
function binsInRow(row: number, rows: number, sampleRate: number) {
  const binAt = (height: number) =>
    (frequencyAtHeight(height) * WINDOW) / sampleRate;
  const low = binAt(1 - (row + 1) / rows);
  const high = binAt(1 - row / rows);
  const count = Math.max(1, Math.ceil(high - low));
  return Array.from(
    { length: count },
    (_, i) => low + ((i + 0.5) * (high - low)) / count,
  );
}

/** A spectrum's value at a place between two of its bins, or nothing past its end. */
function between(spectrum: Float32Array, bin: number) {
  const below = Math.floor(bin);
  if (below + 1 >= spectrum.length) return 0;
  const part = bin - below;
  return spectrum[below] * (1 - part) + spectrum[below + 1] * part;
}

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
