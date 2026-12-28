/** Writes the side view's caption, which says how to read its axis. */
import type { DepthScale } from "@/utils/depth-scale";

const READING_THE_AXIS: Record<DepthScale["kind"], string> = {
  // On an even axis the layers grow in step with distance, so the objects'
  // sizes are in proportion to each other.
  even: "The ones that look larger here really are larger.",
  powers: "Each mark on the axis is ten times farther than the last.",
};

export const sideCaption = (kind: DepthScale["kind"]) =>
  `Each object is shown at its distance from Earth. ${READING_THE_AXIS[kind]}`;
