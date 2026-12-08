import { expect, it } from "vitest";
import { deckleCss } from "./paper-edges";

it("draws the deckled edges as in their snapshot", () => {
  expect(deckleCss().replaceAll(";", ";\n")).toMatchSnapshot();
});
