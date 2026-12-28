import { describe, expect, it } from "vitest";
import { photograph } from "./layers-for-tests";
import { sideCaption } from "./side-caption";
import { AREA } from "./side-data";
import { turnedView } from "./turned-view";

describe("the side view's caption", () => {
  it("compares the objects' sizes on an even axis, where they're in proportion", () => {
    expect(sideCaption("even")).toMatchInlineSnapshot(
      `"Each object is shown at its distance from Earth. The ones that look larger here really are larger."`,
    );
    const { sizeOn } = turnedView({ ...photograph, kind: "even", area: AREA });
    expect(sizeOn(0.8) / sizeOn(0.2)).toBeCloseTo(4);
  });

  it("explains the steps on an axis in powers of ten", () => {
    expect(sideCaption("powers")).toMatchInlineSnapshot(
      `"Each object is shown at its distance from Earth. Each mark on the axis is ten times farther than the last."`,
    );
  });
});
