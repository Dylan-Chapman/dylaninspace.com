import { expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/test-helpers";
import { mistSky } from "./mist-sky";

it("draws the mist as in its snapshot", () => {
  expect(oneStrokePerLine(mistSky())).toMatchSnapshot();
});
