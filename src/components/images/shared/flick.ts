/** Measures a flick at the end of a drag, and slows what it set moving to a stop, the same in the 3D view and the side view. */

// A flick's speed is measured over the last SPEED_MS of the movement, and
// fingers held still for STILL_MS before lifting leave the view still.
const SPEED_MS = 100;
const STILL_MS = 60;

/** About how long a flicked view takes to slow to a stop, as a flicked page does, in milliseconds. */
export const COAST_MS = 300;

/** The share of its speed a coasting view keeps after `elapsed` milliseconds. */
export const speedKept = (elapsed: number) => Math.exp(-elapsed / COAST_MS);

/** Remembers where a drag was over its last moments, to say how fast each of its measures was changing when the fingers lifted. */
export function flickSpeed<Measure extends string>() {
  type Spot = Record<Measure, number>;
  let recent: { time: number; spot: Spot }[] = [];
  return {
    restart() {
      recent = [];
    },
    remember(time: number, spot: Spot) {
      recent.push({ time, spot });
      recent = recent.filter((moment) => time - moment.time <= SPEED_MS);
    },
    /** How much each measure changed per millisecond, for fingers lifted at `time`, or nothing if they were still. */
    at(time: number): Spot | undefined {
      const [first, latest] = [recent[0], recent.at(-1)];
      if (!first || !latest || time - latest.time > STILL_MS) return undefined;
      const took = latest.time - first.time;
      if (took <= 0) return undefined;
      const speeds = (Object.keys(latest.spot) as Measure[]).map((measure) => [
        measure,
        (latest.spot[measure] - first.spot[measure]) / took,
      ]);
      return Object.fromEntries(speeds) as Spot;
    },
  };
}
