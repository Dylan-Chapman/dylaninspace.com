import { expect, it } from "vitest";
import { srcsetWidth } from "./srcset-width";

const srcset =
  "/_astro/a.webp 800w, /_astro/b.webp 1400w, /_astro/c.webp 2048w";
const base = "https://example.com/images/rosette/";

it("gives the width listed for the chosen file", () => {
  expect(srcsetWidth(srcset, "https://example.com/_astro/b.webp", base)).toBe(
    1400,
  );
});

it("gives nothing for a file the srcset doesn't list", () => {
  expect(
    srcsetWidth(srcset, "https://example.com/_astro/d.webp", base),
  ).toBeUndefined();
});

it("gives nothing for a srcset chosen by density", () => {
  expect(
    srcsetWidth(
      "/_astro/a.webp 1x, /_astro/b.webp 2x",
      "https://example.com/_astro/b.webp",
      base,
    ),
  ).toBeUndefined();
});
