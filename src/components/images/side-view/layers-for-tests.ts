/** Layers and a photograph the side view's tests draw: two nebulae, a galaxy behind and two stars. */
import type { DepthLayers } from "@/utils/depth-layers";
import { sideDrawingData } from "./side-data";

export const outline = { x: 500, y: 400, rx: 120, ry: 80, rotation: 20 };
export const photograph = { width: 1000, height: 800, angle: 0.02 };
export const star = (distance: number) => ({
  x: 300,
  y: 200,
  distance,
  magnitude: 9,
  color: 800,
});
export const layers: DepthLayers = {
  objects: [
    { name: "Flaming Star Nebula", distance: 1500, outline },
    { name: "IC 417", distance: 6500, outline: { ...outline, x: 200 } },
  ],
  behind: [
    {
      x: 700,
      y: 600,
      distance: 3000,
      outline: { x: 700, y: 600, rx: 6, ry: 3, rotation: 30 },
    },
  ],
  stars: [star(400), star(9000)],
};
export const data = sideDrawingData(layers, photograph);
