import { describe, expect, it } from "vitest";
import { SYNODIC_MONTH, moonPath, moonPhase, nightOf } from "./moon";

describe("the moon's phase", () => {
  // Moments of the moon's phases, from the U.S. Naval Observatory's tables.
  it.each([
    ["2000-01-06T18:14Z", "New moon", 0, 0],
    ["2000-01-14T13:34Z", "First quarter", 2, 50],
    ["2000-01-21T04:40Z", "Full moon", 4, 100],
    ["2000-01-28T07:57Z", "Last quarter", 6, 50],
    ["2024-11-01T12:47Z", "New moon", 0, 0],
    ["2024-11-15T21:28Z", "Full moon", 4, 100],
    ["2026-06-29T23:57Z", "Full moon", 4, 100],
  ])("at %s is the %s", (moment, name, step, lit) => {
    const phase = moonPhase(new Date(moment));
    expect(phase.name).toBe(name);
    expect(phase.step).toBe(step);
    expect(Math.abs(phase.illuminationPct - lit)).toBeLessThanOrEqual(1);
  });

  it("names a crescent between the new moon and the first quarter", () => {
    expect(moonPhase(new Date("2000-01-10T12:00Z")).name).toBe(
      "Waxing crescent",
    );
  });

  it("gives the moon's age as days since the new moon", () => {
    const newMoon = Date.parse("2024-11-01T12:47Z");
    for (const days of [1, 7, 14, 21, 28]) {
      const { age } = moonPhase(new Date(newMoon + days * 86_400_000));
      expect(age).toBeGreaterThan(0);
      expect(age).toBeLessThan(SYNODIC_MONTH);
      expect(Math.abs(age - days)).toBeLessThan(1);
    }
  });
});

describe("the night of a date", () => {
  it("is the middle of the night that follows the date's evening", () => {
    const date = new Date("2024-03-10");
    expect(nightOf(date, 0).toISOString()).toBe("2024-03-11T00:00:00.000Z");
    // In California, eight hours behind Greenwich.
    expect(nightOf(date, -120).toISOString()).toBe("2024-03-11T08:00:00.000Z");
    // In Japan, nine hours ahead.
    expect(nightOf(date, 135).toISOString()).toBe("2024-03-10T15:00:00.000Z");
  });

  it("counts from the start of the date, whatever its time", () => {
    expect(nightOf(new Date("2024-03-10T22:15Z"), -120)).toEqual(
      nightOf(new Date("2024-03-10"), -120),
    );
  });
});

describe("the lit part of the moon", () => {
  // The path traces the edge of the disc on one side, then comes back along
  // the line between light and dark: an ellipse as wide as `width` times the
  // disc, bulging the same way as the edge of the disc when `bulgesOut`.
  function litPart(age: number) {
    const match = moonPath(age).match(
      /^M0 -1 A1 1 0 0 ([01]) 0 1 A([\d.]+) 1 0 0 ([01]) 0 -1Z$/,
    );
    if (!match) throw new Error(`Not a path of the moon: ${moonPath(age)}`);
    const [, edge, width, line] = match;
    return {
      side: edge === "1" ? "right" : "left",
      width: Number(width),
      bulgesOut: line !== edge,
    };
  }
  const at = (fraction: number) => litPart(fraction * SYNODIC_MONTH);

  it("is on the right while the moon waxes and on the left while it wanes", () => {
    expect(at(0.1).side).toBe("right");
    expect(at(0.4).side).toBe("right");
    expect(at(0.6).side).toBe("left");
    expect(at(0.9).side).toBe("left");
  });

  it("is a crescent before the quarters and gibbous after them", () => {
    expect(at(0.1).bulgesOut).toBe(true);
    expect(at(0.4).bulgesOut).toBe(false);
    expect(at(0.6).bulgesOut).toBe(false);
    expect(at(0.9).bulgesOut).toBe(true);
  });

  it("is half the disc at the quarters", () => {
    expect(at(0.25).width).toBe(0);
    expect(at(0.75).width).toBe(0);
  });

  it("is nothing at the new moon and the whole disc at the full moon", () => {
    expect(at(0)).toEqual({ side: "right", width: 1, bulgesOut: true });
    expect(at(0.5)).toEqual({ side: "left", width: 1, bulgesOut: false });
  });
});
