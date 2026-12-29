import { expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/test-helpers";
import { nightSky } from "./night-sky";

it("draws the night sky as in its snapshot", () => {
  expect(oneStrokePerLine(nightSky())).toMatchSnapshot();
});
