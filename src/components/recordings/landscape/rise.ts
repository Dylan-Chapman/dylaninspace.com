/** Times each new sound to finish rising at the front edge just as it's heard. */
import { mix } from "./glide";

export const RISE_SECONDS = 0.25;

/** The time at the landscape's front edge, a little ahead of the sound while the landscape is running. */
export const edgeAt = (playing: number, seconds: number, running: number) =>
  mix(seconds, playing + RISE_SECONDS, running);

/** How far back from the front edge sounds have finished rising, as a share of the landscape. */
export const risenAge = ({
  running,
  span,
}: {
  running: number;
  span: number;
}) => (running * RISE_SECONDS) / span;
