/** Layers and a photograph the side view's tests draw: two nebulae, a galaxy behind and two stars. */
import type { DepthLayers } from "@/utils/depth-layers";
import { sideDrawingData, type SideDrawingData } from "./side-data";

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

/** The Flaming Star sample's drawing, whose names crowd each other on a phone. */
export const flamingStar: SideDrawingData = {
  width: 8588,
  height: 6408,
  angle: 0.077,
  kind: "even",
  objects: [
    {
      name: "Flaming Star Nebula",
      at: 0.125,
      outline: { x: 1890, y: 3400, rx: 2060, ry: 2950, rotation: 0 },
    },
    {
      name: "IC 410",
      at: 0.917,
      outline: { x: 4720, y: 1540, rx: 1545, ry: 1730, rotation: 0 },
    },
    {
      name: "NGC 1893",
      at: 0.882,
      outline: { x: 4521, y: 1596, rx: 584, ry: 584, rotation: 80 },
    },
    {
      name: "IC 417",
      at: 0.542,
      outline: { x: 6960, y: 3140, rx: 1115, ry: 1220, rotation: 0 },
    },
    {
      name: "NGC 1931",
      at: 0.608,
      outline: { x: 8200, y: 2560, rx: 345, ry: 320, rotation: 0 },
    },
  ],
  behind: [],
  marks: [
    { at: 0, name: "Earth", named: true },
    { at: 0.25, name: "3,000", named: true },
    { at: 0.5, name: "6,000", named: true },
    { at: 0.75, name: "9,000", named: true },
    { at: 1, name: "12,000", named: true },
  ],
};
