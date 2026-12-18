import { expect, it } from "vitest";
import { compareStars } from "./compare-stars";
import type { StarDetails } from "./stars";

function field(count = 201) {
  const details: StarDetails[] = Array.from({ length: count }, (_, i) => ({
    gaia: String(i),
    parallax: 10,
    parallaxError: 1,
    ruwe: 1,
  }));
  const stars = {
    nearest: Float32Array.from(details, (_, i) => 1000 - i * 3),
    farthest: Float32Array.from(details, (_, i) => 1001 - i * 3),
    magnitude: Uint16Array.from(details, (_, i) => i),
  };
  return { stars, details };
}

it("compares reliable distances and respects ties at the brightness cutoff", () => {
  const { stars, details } = field();
  stars.magnitude[9] = 10;
  compareStars(stars, details);
  expect(details[0].distinction).toBe("bright");
  expect(details[9].distinction).toBeUndefined();
  expect(details[200].distinction).toBe("nearest");
  expect(details[199].distinction).toBe("near");
});

it("does not choose a nearest star when ranges overlap or the field is small", () => {
  for (const count of [99, 201]) {
    const { stars, details } = field(count);
    details[count - 1].ruwe = 2;
    details[count - 2].parallax = 1;
    stars.farthest[count - 3] += 5;
    compareStars(stars, details);
    expect(details.some((d) => d.distinction === "nearest")).toBe(false);
    if (count < 100) expect(details.some((d) => d.distinction)).toBe(false);
  }
});
