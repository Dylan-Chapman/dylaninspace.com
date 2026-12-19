/** What an image's depth figure needs from its page. */
import type { DepthLayers } from "@/utils/depth-layers";

export interface DepthFigureData {
  /** The layers, worked out only if the text has a figure. */
  layers: () => DepthLayers;
  /** The photograph the objects are cut out of: the starless one, if the image has one. */
  photograph: ImageMetadata;
  /** The photograph's size in pixels, which the plate solve counts in. */
  width: number;
  height: number;
  /** How wide the photograph is on the sky, in radians. */
  angle: number;
}
