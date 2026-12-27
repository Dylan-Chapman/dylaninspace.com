/** Which objects the 3D view lets the reader choose, on a photograph seen from Earth at one screen pixel for each of its own. */
import { expect, it } from "vitest";
import type { ObjectInView } from "@/utils/other-objects";
import { objectFinder } from "./find-object";
import type { Projection } from "./projection";

const object = (simbad: string, x: number, place?: boolean): ObjectInView => ({
  simbad,
  name: simbad,
  kind: "",
  text: "",
  details: {},
  outline: { x, y: 0, rx: 20, ry: 20, rotation: 0 },
  place,
});
const projection = {
  photoPixelsPerPixel: () => 1,
  onPlane: (x: number, y: number) => [x, y],
  camera: () => ({ eye: [0, 0, 0], aim: [0, 0] }),
  pixel: 1,
  nebula: 1,
} as unknown as Projection;

it("finds a place outlined by hand only while what's worth finding is listed", () => {
  let listing = false;
  const finder = objectFinder({
    objects: [object("NGC 1", -100), object("A pillar", 100, true)],
    projection,
    stage: { clientWidth: 900, clientHeight: 600 },
    shown: { along: 0, x: 0, y: 0 },
    offersPlaces: () => listing,
  });
  const found = () => [
    finder.at([-100, 0], 5),
    finder.at([100, 0], 5),
    finder.onStage(1),
  ];
  expect(found()).toEqual([0, -1, false]);
  listing = true;
  expect(found()).toEqual([0, 1, true]);
});
