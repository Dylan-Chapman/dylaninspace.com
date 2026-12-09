import { describe, expect, it } from "vitest";
import { bestSeen, dateHighest, whenHighest } from "@/utils/sky/best-seen";

describe("bestSeen", () => {
  it("names the month and where to look from Oklahoma", () => {
    // The Rosette, in Monoceros.
    expect(bestSeen(98, 5, 35)).toBe("February evenings, high in the south");
    // The Andromeda Galaxy.
    expect(bestSeen(10.7, 41.3, 35)).toBe("November evenings, nearly overhead");
    // Antares, in Scorpius.
    expect(bestSeen(247.4, -26.4, 35)).toBe("July evenings, in the south");
  });

  it("says a point near the pole is up all year", () => {
    // Bode's Galaxy.
    expect(bestSeen(148.9, 69.1, 35)).toBe(
      "All year, highest on April evenings, high in the north",
    );
  });

  it("has no answer for a point that never rises", () => {
    expect(bestSeen(80, -70, 35)).toBeUndefined();
  });
});

describe("dateHighest", () => {
  it("puts Orion's part of the sky highest in late January", () => {
    const date = dateHighest(85);
    expect(date.getUTCMonth()).toBe(0);
    expect(date.getUTCDate()).toBeGreaterThan(15);
  });
});

describe("whenHighest", () => {
  it("gives the month, the way to face and how high", () => {
    expect(whenHighest(98, 5, 35)).toEqual({
      month: "February",
      facing: "south",
      altitude: 60,
      allYear: false,
    });
  });
});
