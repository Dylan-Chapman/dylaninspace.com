/** What an image's side view needs from its page. */
import type { DepthLayers } from "@/utils/depth-layers";

export interface SideViewData {
  /** What the side view shows, for someone who can't see it. */
  alt: string;
  /** A sentence or two under the drawing that says how to read it. */
  caption: string;
  /** How many degrees to the side it's seen from. */
  turn?: number;
  /** Adds a small print of each object under the drawing. */
  prints?: boolean;
  /** The layers, worked out only for an image with a side view. */
  layers: () => DepthLayers;
  /** The photograph the objects are cut out of: the starless one, if the image has one. */
  photograph: ImageMetadata;
  /** The photograph's size in pixels, which the plate solve counts in. */
  width: number;
  height: number;
  /** How wide the photograph is on the sky, in radians. */
  angle: number;
}
