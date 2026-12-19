import { describe, expect, it } from "vitest";
import { depthScale, EARTH_GAP, markName } from "./depth-scale";

describe("a depth figure's axis", () => {
  // The Flaming Star at 1,500 light-years and the Tadpoles at 11,000.
  const auriga = depthScale([1500, 7100, 11000], [120, 3000, 40000]);

  it("counts light-years evenly from Earth when the objects are within twenty times each other's distance", () => {
    expect(auriga.kind).toBe("even");
    expect(auriga.at(0)).toBe(0);
    expect(auriga.at(6000)).toBe(0.5);
  });

  it("ends an even axis at a round distance past the farthest object, marked in round steps", () => {
    expect(auriga.marks.map(({ distance }) => distance)).toEqual([
      0, 3000, 6000, 9000, 12000,
    ]);
    expect(auriga.marks.every(({ named }) => named)).toBe(true);
  });

  // The Pinwheel at 21 million light-years, and galaxies behind it out to 3.8 billion.
  const pinwheel = depthScale([21e6, 87e6, 3.8e9], [168, 5000, 69000]);

  it("steps by powers of ten when the objects are farther apart, jumping from Earth to the power below the nearest star", () => {
    expect(pinwheel.kind).toBe("powers");
    expect(pinwheel.at(0)).toBe(0);
    expect(pinwheel.at(100)).toBe(EARTH_GAP);
    expect(pinwheel.at(3.8e9)).toBeCloseTo(1);
    expect(pinwheel.at(1e6)).toBeCloseTo(
      EARTH_GAP + (1 - EARTH_GAP) * (4 / Math.log10(3.8e7)),
    );
  });

  it("names Earth and every other power of ten when there are too many to name them all", () => {
    expect(pinwheel.marks.filter(({ named }) => named)).toEqual([
      { distance: 0, named: true },
      { distance: 100, named: true },
      { distance: 10_000, named: true },
      { distance: 1e6, named: true },
      { distance: 1e8, named: true },
    ]);
    expect(pinwheel.marks).toHaveLength(9);
  });

  it("jumps to the nearest object when there are no stars", () => {
    expect(depthScale([21e6, 3.8e9], []).at(1e7)).toBe(EARTH_GAP);
  });
});

describe("a mark's name", () => {
  it("names the start of an even axis Earth and writes large distances in words", () => {
    expect(markName(0)).toBe("Earth");
    expect(markName(6000)).toBe("6,000");
    expect(markName(1e7)).toBe("10 million");
    expect(markName(1e9)).toBe("1 billion");
  });
});
