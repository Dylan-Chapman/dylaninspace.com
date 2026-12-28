/** Rounds off a recording's loudness, and finds how loud it is around each sound. */

/** Loudness from 0 to 255 in a grid, row by row from the highest frequency down, with time across. */
export interface Grid {
  columns: number;
  rows: number;
  values: ArrayLike<number>;
}

/** How far to round, in columns of time and in rows of frequency. Either can be a fraction. */
export interface Reach {
  columns: number;
  rows: number;
}

/**
 * Widens every sound to its loudest neighbor and then averages by the same
 * reach, so a short, loud sound becomes a round hill at its full height.
 * Averaging alone would nearly flatten it.
 */
export const smoothed = (grid: Grid, reach: Reach) =>
  combined(grid, reach, [loudestAlong, averageAlong]);

/** Averages every sound with those around it, so what's left is how loud it is thereabouts. */
export const averaged = (grid: Grid, reach: Reach) =>
  combined(grid, reach, [averageAlong]);

function combined(
  { columns, rows, values }: Grid,
  reach: Reach,
  ways: (typeof averageAlong)[],
): Grid {
  let latest: Float32Array = new Float32Array(values);
  for (const way of ways) {
    latest = alongRuns(latest, reach.columns, way, {
      runs: rows,
      length: columns,
      step: 1,
      apart: columns,
    });
    latest = alongRuns(latest, reach.rows, way, {
      runs: columns,
      length: rows,
      step: columns,
      apart: 1,
    });
  }
  return { columns, rows, values: latest };
}

/**
 * Combines the values along every row or every column. Each run is copied out
 * first, with its ends repeated past them, since checking for the ends at
 * every value took seconds on a long recording.
 */
function alongRuns(
  values: Float32Array,
  reach: number,
  way: typeof averageAlong,
  layout: Record<"runs" | "length" | "step" | "apart", number>,
) {
  const { runs, length, step, apart } = layout;
  const past = Math.ceil(reach);
  if (past === 0) return values;
  const run = new Float32Array(length + 2 * past);
  const result = new Float32Array(values.length);
  for (let start = 0; start < runs * apart; start += apart) {
    for (let i = 0; i < length; i++) run[past + i] = values[start + i * step];
    run.fill(run[past], 0, past);
    run.fill(run[past + length - 1], past + length);
    const combined = way(run, reach);
    for (let i = 0; i < length; i++) result[start + i * step] = combined[i];
  }
  return result;
}

/** The grid with only every so many columns, each the loudest of those around it. */
export function thinned({ columns, rows, values }: Grid, every: number): Grid {
  if (every === 1) return { columns, rows, values };
  const kept = Math.ceil((columns - 1) / every) + 1;
  const result = new Float32Array(kept * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < kept; column++) {
      const from = Math.max(0, Math.ceil((column - 0.5) * every));
      const to = Math.min(columns - 1, Math.floor((column + 0.5) * every));
      let most = 0;
      for (let i = from; i <= to; i++)
        most = Math.max(most, values[row * columns + i]);
      result[row * kept + column] = most;
    }
  }
  return { columns: kept, rows, values: result };
}

/** The loudest within reach of each value in a run whose ends repeat. */
function loudestAlong(run: Float32Array, reach: number) {
  const past = Math.ceil(reach);
  const whole = Math.floor(reach);
  const result = new Float32Array(run.length - 2 * past);
  for (let i = 0; i < result.length; i++) {
    const here = i + past;
    let most = 0;
    for (let j = here - whole; j <= here + whole; j++)
      if (run[j] > most) most = run[j];
    if (past > whole) {
      const beyond = Math.max(most, run[here - past], run[here + past]);
      most += (beyond - most) * (reach - whole);
    }
    result[i] = most;
  }
  return result;
}

/** The average within reach of each value in a run whose ends repeat, counting nearer ones for more. */
function averageAlong(run: Float32Array, reach: number) {
  const past = Math.ceil(reach);
  const weights = Float64Array.from(
    { length: 2 * past + 1 },
    (_, i) => reach + 1 - Math.abs(i - past),
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const result = new Float32Array(run.length - 2 * past);
  for (let i = 0; i < result.length; i++) {
    let sum = 0;
    for (let j = 0; j < weights.length; j++) sum += run[i + j] * weights[j];
    result[i] = sum / total;
  }
  return result;
}
