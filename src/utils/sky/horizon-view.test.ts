import { describe, expect, it } from "vitest";
import { boxOf, overlaps } from "@/utils/sky/chart";
import { closeUp } from "@/utils/sky/finder-chart";
import {
  HORIZON,
  NAME_SIZE,
  STAR_NAME_SIZE,
  WIDE,
  horizonView,
} from "@/utils/sky/horizon-view";
import { rosette as rosetteSolve } from "@/utils/sky/test-helpers";

const { area } = closeUp(rosetteSolve, 4585, 3475, "Mon", 35);
const rosette = horizonView([98, 5], "Mon", 35, area);
const unmarked = { x: -10, y: -10, size: 1 };

describe("horizonView", () => {
  it("faces south toward the Rosette, with it straight ahead and above the horizon", () => {
    expect(rosette.facing).toBe("south");
    const [x, y] = rosette.target;
    expect(x).toBeCloseTo(WIDE / 2, 1);
    expect(y).toBeLessThan(HORIZON);
    const south = rosette.compass.find(({ text }) => text === "S")!;
    expect(south.x).toBeCloseTo(WIDE / 2, 1);
  });

  it("faces north toward a galaxy near the pole", () => {
    // Bode's Galaxy.
    expect(horizonView([148.9, 69.1], "UMa", 35, unmarked).facing).toBe(
      "north",
    );
  });

  it("shows sky past the zenith above a photograph overhead, as it does above one low in the south", () => {
    // The California Nebula, which passes just north of overhead.
    const overhead = horizonView([59.9, 36.5], "Per", 35, unmarked);
    expect(Math.abs(overhead.target[1] - rosette.target[1])).toBeLessThan(2);
  });

  it("puts east to the left facing south", () => {
    const east = rosette.compass.find(({ text }) => text === "SE")!;
    expect(east.x).toBeLessThan(WIDE / 2);
  });

  it("names the patterns and bright stars in view, and the photograph's constellation", () => {
    expect(rosette.names.map(({ text }) => text)).toEqual(
      expect.arrayContaining(["Monoceros", "Orion"]),
    );
    expect(rosette.starNames.map(({ text }) => text)).toEqual(
      expect.arrayContaining(["Betelgeuse", "Sirius", "Procyon"]),
    );
  });

  it("leaves out a star too low in the south to see", () => {
    expect(rosette.starNames.map(({ text }) => text)).not.toContain("Canopus");
  });

  it("names a pattern only when most of it is in view", () => {
    // Facing north toward the California Nebula, with a corner of Orion
    // overhead.
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked);
    expect(california.names.map(({ text }) => text)).not.toContain("Orion");
  });

  it("names the pattern “Finding it” starts from, even with only some of it in view", () => {
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked, "Orion");
    expect(california.names.map(({ text }) => text)).toContain("Orion");
  });

  it("numbers the close-up's area at its top-left corner when that corner is clear", () => {
    const clear = { x: 150, y: 20, size: 10 };
    expect(horizonView([98, 5], "Mon", 35, clear).areaNumber).toEqual(
      expect.objectContaining({ x: 150, anchor: "start", text: "2" }),
    );
  });

  it("moves the area's number to another corner when a star or line is in the way", () => {
    // The Pinwheel Galaxy, with Alkaid just below its area's top-left corner.
    const pinwheel = horizonView([210.8, 54.35], "UMa", 35, {
      x: 94.32,
      y: 20.21,
      size: 11.37,
    });
    expect(pinwheel.areaNumber).toEqual(
      expect.objectContaining({ x: 94.32 + 11.37, anchor: "end" }),
    );
  });

  it("doesn't name a pattern twice when it's the photograph's constellation", () => {
    const orion = horizonView([84, -5.4], "Ori", 35, unmarked);
    expect(orion.names.filter(({ text }) => text === "Orion")).toHaveLength(1);
  });

  it("keeps names apart, inside the view and above the horizon", () => {
    const boxes = [
      ...rosette.names.map((label) => boxOf(label, NAME_SIZE)),
      ...rosette.starNames.map((label) => boxOf(label, STAR_NAME_SIZE)),
    ];
    boxes.forEach((box, i) => {
      expect(box.left).toBeGreaterThan(0);
      expect(box.right).toBeLessThan(WIDE);
      expect(box.bottom).toBeLessThan(HORIZON);
      boxes.slice(i + 1).forEach((other) => {
        expect(overlaps(box, other)).toBe(false);
      });
    });
  });
});
