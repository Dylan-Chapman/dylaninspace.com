import { expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/svg-strokes";
import { drawPlant } from "./reeds";

it.each(["tuft", "reeds", "seedhead"] as const)(
  "draws %s as in its snapshot",
  (kind) => {
    const { fills, lines, fine } = drawPlant("horizon-0", kind);
    expect({
      fills: oneStrokePerLine(fills),
      lines: oneStrokePerLine(lines),
      fine: oneStrokePerLine(fine),
    }).toMatchSnapshot();
  },
);
