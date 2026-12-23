import { expect, it } from "vitest";
import { secondsIn } from "./clock.ts";

it("reads minutes and seconds, hours too, or only seconds", () => {
  expect(secondsIn("1:30")).toBe(90);
  expect(secondsIn("1:02:03")).toBe(3723);
  expect(secondsIn("90")).toBe(90);
  expect(secondsIn("0:12.5")).toBe(12.5);
});

it("reads nothing from what isn't a time", () => {
  for (const text of ["", "3m", "1:", "-5", "1:2:3:4"]) {
    expect(secondsIn(text)).toBeUndefined();
  }
});
