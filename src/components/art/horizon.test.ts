import { expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/test-helpers";
import { drawHorizon } from "./horizon";

it("draws the horizon and where its plants stand as in its snapshot", () => {
  const { hills, placed } = drawHorizon("horizon", [
    { at: 0.02, kind: "reeds" },
    { at: 0.965, kind: "tuft" },
  ]);
  expect(
    hills.map((hill) => ({ ...hill, d: oneStrokePerLine(hill.d) })),
  ).toMatchSnapshot();
  expect(placed).toMatchSnapshot();
});
