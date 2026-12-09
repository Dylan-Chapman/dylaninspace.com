import { describe, expect, it } from "vitest";
import { toEquinox1875 } from "@/utils/sky/precession";

describe("toEquinox1875", () => {
  // The IAU drew the borders along round values of 1875's grid, and the
  // catalog of borders in J2000 moved their corners from there.
  it.each([
    [95.2257, -0.0537, 6 + 14.5 / 60, 0],
    [95.348, 9.9455, 6 + 14.5 / 60, 10],
    [105.7428, 11.8213, 6 + 56 / 60, 12],
  ])(
    "moves the corner of Monoceros at %f°, %f° back onto 1875's grid",
    (ra, dec, hours, degrees) => {
      const [ra1875, dec1875] = toEquinox1875(ra, dec);
      expect(ra1875 / 15).toBeCloseTo(hours, 3);
      expect(dec1875).toBeCloseTo(degrees, 3);
    },
  );
});
