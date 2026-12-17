import { describe, expect, it } from "vitest";
import { movedApart, namesRest } from "./names-rest";

describe("whether the view moved between frames", () => {
  const before = new Map([
    ["a", { x: 100, y: 100 }],
    ["b", { x: 200, y: 200 }],
  ]);

  it("did when anything moved at least as far as asked", () => {
    const after = new Map([
      ["a", { x: 100, y: 100 }],
      ["b", { x: 200, y: 200.5 }],
    ]);
    expect(movedApart(before, after, 0.5)).toBe(true);
  });

  it("didn't when everything moved less than that", () => {
    const after = new Map([
      ["a", { x: 100.2, y: 100.2 }],
      ["b", { x: 199.8, y: 200 }],
    ]);
    expect(movedApart(before, after, 0.5)).toBe(false);
  });

  it("didn't just because something appeared or went", () => {
    const after = new Map([
      ["a", { x: 100, y: 100 }],
      ["c", { x: 500, y: 500 }],
    ]);
    expect(movedApart(before, after, 0.5)).toBe(false);
  });
});

describe("how long names hold their places", () => {
  it("is the whole rest from a frame where the view moved", () => {
    expect(namesRest(250)(true, 1000)).toBe(250);
  });

  it("counts down through still frames, rather than ending at the first", () => {
    const holdFor = namesRest(250);
    holdFor(true, 1000);
    expect(holdFor(false, 1016)).toBe(234);
    expect(holdFor(false, 1200)).toBe(50);
    expect(holdFor(false, 1250)).toBe(0);
  });

  it("starts again whenever the view moves", () => {
    const holdFor = namesRest(250);
    holdFor(true, 1000);
    holdFor(false, 1100);
    expect(holdFor(true, 1200)).toBe(250);
  });

  it("is nothing before the view has moved at all", () => {
    expect(namesRest(250)(false, 1000)).toBe(0);
  });
});
