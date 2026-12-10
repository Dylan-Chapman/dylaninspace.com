import { describe, expect, it } from "vitest";
import { LINES, nameColor } from "./chart-style";

describe("chart style", () => {
  it("draws each group of lines stronger than the one before", () => {
    const widths = [LINES.others, LINES.patterns, LINES.figure].map(
      ({ width }) => width,
    );
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
  });

  it("writes a pattern's name in ink and a star's muted", () => {
    expect(nameColor("pattern")).toBe("ink");
    expect(nameColor("star")).toBe("muted");
  });
});
