import { describe, expect, it } from "vitest";
import { separation } from "@/utils/sky/chart";
import { landmarks, patterns } from "@/utils/sky/landmarks";

const names = landmarks.map(({ name }) => name);
const labels = landmarks.map(({ label, name }) => label ?? name);

describe("landmarks", () => {
  it("counts the bright stars of each pattern, saying where each one is in it", () => {
    expect(names).toContain("Dubhe, in the Big Dipper’s bowl");
    expect(names).toContain("Mirach, in Andromeda");
    expect(landmarks.find(({ label }) => label === "Dubhe")?.pattern).toBe(
      "Big Dipper",
    );
  });

  it("leaves out a pattern's stars too faint to start from", () => {
    // Wasat, in Gemini, is magnitude 3.5.
    expect(labels).not.toContain("Wasat");
  });

  it("leaves a star beside a better-known landmark to that landmark", () => {
    // Mintaka and Alnitak, beside Alnilam in Orion's Belt.
    expect(labels).toContain("Orion’s Belt");
    expect(labels).not.toContain("Mintaka");
    expect(labels).not.toContain("Alnitak");
    // Deneb is in the Northern Cross, but people know it by itself.
    expect(names).toContain("Deneb");
    expect(labels.filter((label) => label === "Deneb")).toHaveLength(1);
  });

  it("uses every place a pattern gives for one of its stars", () => {
    for (const { places = {} } of patterns)
      for (const [star, place] of Object.entries(places))
        expect(names).toContain(`${star}, ${place}`);
  });

  it("gives a group of stars its members, starting from the star it's at", () => {
    const pleiades = landmarks.find(({ label }) => label === "Pleiades")!;
    expect(pleiades.members).toHaveLength(6);
    expect(pleiades.members![0]).toEqual(pleiades.point);
    for (const member of pleiades.members!)
      expect(separation(member, pleiades.point)).toBeLessThan(1);
    expect(landmarks.find(({ name }) => name === "Vega")?.members).toBe(
      undefined,
    );
  });

  it("lists each star once, in the first pattern it's in", () => {
    expect(new Set(labels).size).toBe(labels.length);
    expect(names).toContain("Alpheratz, at a corner of the Great Square");
  });
});
