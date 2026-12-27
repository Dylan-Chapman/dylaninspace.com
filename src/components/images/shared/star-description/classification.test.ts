import { expect, it } from "vitest";
import { explainKind, tooBrightForWhiteDwarf } from "./classification";
import { star } from "./test-helpers";

it("keeps independent context and skips repeated explanations", () => {
  expect(explainKind("EB*", { hasObservation: true })).toContain("passes");
  expect(
    explainKind("EB*", { hasObservation: true, varies: true }),
  ).toBeUndefined();
  expect(explainKind("Y*O", { hasObservation: true })).toBeUndefined();
  expect(explainKind("WD*", { hasObservation: true, varies: true })).toContain(
    "core",
  );
});

it("explains confirmed kinds and leaves candidates and unknown kinds alone", () => {
  expect(explainKind("EB*")).toContain("passes");
  expect(explainKind("No*")).toContain("white dwarf");
  for (const kind of ["EB?", "WD?", "*", undefined])
    expect(explainKind(kind)).toBeUndefined();
});

it("doubts a white dwarf that gives off as much light as an ordinary star", () => {
  const measured = { kind: "WD*", parallax: 5, parallaxError: 0.02 };
  const at = (likely: number) => ({
    likely,
    nearest: likely - 5,
    farthest: likely + 5,
  });
  // The test star is magnitude 11.4.
  expect(tooBrightForWhiteDwarf(star(measured, at(650)))).toBe(true);
  expect(tooBrightForWhiteDwarf(star(measured, at(40)))).toBe(false);
  expect(
    tooBrightForWhiteDwarf(star({ ...measured, kind: "RG*" }, at(650))),
  ).toBe(false);
});

it("doesn't doubt a white dwarf whose distance is only an estimate", () => {
  const estimated = { kind: "WD*", parallax: 0.1, parallaxError: 0.2 };
  expect(tooBrightForWhiteDwarf(star(estimated))).toBe(false);
});
