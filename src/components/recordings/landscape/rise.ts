/** Times each new sound's rise at the front edge to when it's heard. */
import { mix } from "./glide";

/** How long a sound takes to rise, in seconds. */
export const RISE_SECONDS = 0.25;
/** How far through its rise a sound is heard, as a share of that time: 0 as it starts to rise, 1 at its full height. */
const HEARD_AT = 0.6;
/** How long before it's heard a sound starts to rise. */
export const LEAD_SECONDS = RISE_SECONDS * HEARD_AT;

/** The time at the landscape's front edge, a little ahead of the sound while the landscape is running. */
export const edgeAt = (playing: number, seconds: number, running: number) =>
  mix(seconds, playing + LEAD_SECONDS, running);

/** How far back from the front edge the sound being heard is, as a share of the landscape. */
export const heardAge = ({
  running,
  span,
}: {
  running: number;
  span: number;
}) => (running * LEAD_SECONDS) / span;
