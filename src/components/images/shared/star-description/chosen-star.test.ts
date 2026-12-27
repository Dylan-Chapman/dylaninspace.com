/** The measurements for the same star in both views. */
import { expect, it } from "vitest";
import { NO_COLOR } from "@/utils/stars";
import { starAt } from "./chosen-star";

it("takes the chosen star's distances and converts its brightness and color from thousandths of a magnitude", () => {
  const stars = {
    distance: new Float32Array([150, 640]),
    nearest: new Float32Array([140, 620]),
    farthest: new Float32Array([170, 670]),
    magnitude: new Uint16Array([9000, 4910]),
    color: new Int16Array([NO_COLOR, 850]),
  };
  const details = { gaia: "3346050969815830784", simbad: "f01 Ori" };
  expect(starAt(stars, 1, details)).toEqual({
    likely: 640,
    nearest: 620,
    farthest: 670,
    magnitude: 4.91,
    color: 0.85,
    details,
  });
  expect(starAt(stars, 0).color).toBeUndefined();
});
