import { expect, it } from "vitest";
import { reachOf } from "./pointer-reach";

it("lets a finger or a pen reach further than a mouse", () => {
  expect(reachOf("mouse")).toBe(4);
  expect(reachOf("touch")).toBe(22);
  expect(reachOf("pen")).toBe(22);
});
