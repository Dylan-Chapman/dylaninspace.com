/** How sounds rise from the ground at the landscape's front edge and at the recording's start, and when in its rise a new sound is heard. */
import { mix } from "./glide";
import { smoothstep } from "./surface";

/** How long a new sound takes to rise, in seconds. */
export const RISE_SECONDS = 0.25;
/** How far through its rise a sound is heard, as a share of that time: 0 as it starts to rise, 1 at its full height. */
const HEARD_AT = 0.6;
/** How long before it's heard a sound starts to rise. */
export const LEAD_SECONDS = RISE_SECONDS * HEARD_AT;

/** How much of a whole recording slopes to the ground at each end, as a share of its length. Matched by eye, to look like a steep face without lowering much real sound. */
export const WHOLE_SLOPE = 0.015;

/**
 * How much of its height a sound has, from 0 to 1. It rises from the ground at
 * the front edge, and in the whole recording at the start too, so neither end
 * looks cut off in midair.
 */
export function risenAt(
  time: number,
  { edge, span, running }: Record<"edge" | "span" | "running", number>,
) {
  const slope = WHOLE_SLOPE * span;
  const atFront = smoothstep(0, mix(slope, RISE_SECONDS, running), edge - time);
  return atFront * mix(smoothstep(0, slope, time), 1, running);
}

/** How far back from the front edge the sound being heard is, as a share of the landscape. */
export const heardAge = ({
  running,
  span,
}: {
  running: number;
  span: number;
}) => (running * LEAD_SECONDS) / span;
