import { expect, it } from "vitest";
import { explainKind } from "./classification";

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
