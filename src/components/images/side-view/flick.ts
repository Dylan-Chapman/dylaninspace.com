/** Keeps the drawing turning for a moment after a quick drag, slowing to a stop. */

// A flick's speed is measured over the last SPEED_MS of the drag, and a
// finger held still for STILL_MS before lifting leaves the drawing still.
const SPEED_MS = 100;
const STILL_MS = 60;
// About how long a flicked drawing takes to slow to a stop, as long as the
// 3D view does.
const COAST_MS = 300;

/** Remembers a drag's latest turns, to say how fast it was turning when the finger lifted. */
export function dragSpeed() {
  let recent: { time: number; turn: number }[] = [];
  return {
    restart() {
      recent = [];
    },
    remember(time: number, turn: number) {
      recent.push({ time, turn });
      recent = recent.filter((moment) => time - moment.time <= SPEED_MS);
    },
    /** How many degrees it turned each millisecond, for a finger lifted at `time`. */
    at(time: number) {
      const [first, latest] = [recent[0], recent.at(-1)];
      if (!first || !latest || time - latest.time > STILL_MS) return 0;
      const took = latest.time - first.time;
      return took > 0 ? (latest.turn - first.turn) / took : 0;
    },
  };
}

/** How many degrees a drawing let go at `speed` has turned on its own after `elapsed` milliseconds. */
export const coasted = (speed: number, elapsed: number) =>
  speed * COAST_MS * (1 - Math.exp(-elapsed / COAST_MS));

/** Whether a drawing let go at `speed` has too little left to turn to see. */
export const hasStopped = (speed: number, elapsed: number) =>
  Math.abs(speed * COAST_MS - coasted(speed, elapsed)) < 0.05;
