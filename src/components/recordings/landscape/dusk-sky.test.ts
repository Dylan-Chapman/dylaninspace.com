import { expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/test-helpers";
import { duskSky } from "./dusk-sky";

it("draws the dusk as in its snapshot", () => {
  expect(oneStrokePerLine(duskSky())).toMatchSnapshot();
});
