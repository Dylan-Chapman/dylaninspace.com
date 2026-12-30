import { expect, it, vi } from "vitest";
import { remembered } from "./remembered";

const key = (name: string) => name;

it("makes each thing once, even when it's asked for again before it's done", async () => {
  const make = vi.fn(async (name: string) => `a drawing of ${name}`);
  const draw = remembered(make, key);
  const both = await Promise.all([draw("wind"), draw("wind")]);
  expect(both).toEqual(["a drawing of wind", "a drawing of wind"]);
  await draw("wind");
  expect(make).toHaveBeenCalledTimes(1);
});

it("makes another for a different key", async () => {
  const draw = remembered(async (name: string) => name, key);
  expect(await draw("wind")).toBe("wind");
  expect(await draw("rain")).toBe("rain");
});

it("tries again after a failure", async () => {
  const make = vi
    .fn(async (name: string) => name)
    .mockRejectedValueOnce(new Error("no such recording"));
  const draw = remembered(make, key);
  await expect(draw("wind")).rejects.toThrow("no such recording");
  expect(await draw("wind")).toBe("wind");
});
