import { describe, expect, it } from "vitest";
import { drawHorizon } from "./horizon";
import { deckleCss } from "./paper-edges";
import { drawPlant } from "./reeds";

// One stroke to a line, so a snapshot's diff shows which strokes changed.
const strokes = (d: string) => d.replaceAll("M", "\nM");

describe("how the generated art looks", () => {
  it("draws the horizon and where its plants stand as in its snapshot", () => {
    const { hills, placed } = drawHorizon("horizon", [
      { at: 0.02, kind: "reeds" },
      { at: 0.965, kind: "tuft" },
    ]);
    expect(
      hills.map((hill) => ({ ...hill, d: strokes(hill.d) })),
    ).toMatchSnapshot();
    expect(placed).toMatchSnapshot();
  });

  it.each(["tuft", "reeds", "seedhead"] as const)(
    "draws %s as in its snapshot",
    (kind) => {
      const { fills, lines, fine } = drawPlant("horizon-0", kind);
      expect({
        fills: strokes(fills),
        lines: strokes(lines),
        fine: strokes(fine),
      }).toMatchSnapshot();
    },
  );

  it("draws the deckled edges as in their snapshot", () => {
    expect(deckleCss().replaceAll(";", ";\n")).toMatchSnapshot();
  });
});
