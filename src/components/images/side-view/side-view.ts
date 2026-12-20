/** What an image's side view needs from its page. */
import type { DepthLayers } from "@/utils/depth-layers";

export interface SideViewData {
  /** What the side view shows, for someone who can't see it. */
  alt: string;
  /** A sentence or two under the drawing that says how to read it. */
  caption: string;
  /** How many degrees to the side it's seen from. */
  turn?: number;
  /** Whether it opens with its stars hidden. */
  hideStars?: boolean;
  /** The layers, worked out only for an image with a side view. */
  layers: () => DepthLayers;
  /** The photograph the objects are cut out of: the starless one, if the image has one. */
  photograph: ImageMetadata;
  /** Where that photograph is on disk, for cutting out the objects. */
  file: string;
  /** The photograph's size in pixels, which the plate solve counts in. */
  width: number;
  height: number;
  /** How wide the photograph is on the sky, in radians. */
  angle: number;
  /** Where the browser fetches the drawing's images from, such as `${images}/0.webp`, once it's opened. */
  images: string;
  /** Where the browser fetches the stars it draws once the reader turns the drawing, if the image has star data. */
  stars?: string;
}
