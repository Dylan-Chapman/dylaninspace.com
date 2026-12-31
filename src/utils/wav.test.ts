import { expect, it } from "vitest";
import { wavOf } from "./wav";

it("alternates between the channels, after a header that says how to read them", () => {
  const file = wavOf(
    [new Float32Array([0.5, 0.25]), new Float32Array([-0.5, -0.25])],
    48_000,
  );
  const view = new DataView(file.buffer);
  expect(new TextDecoder().decode(file.slice(0, 4))).toBe("RIFF");
  expect(view.getUint16(22, true)).toBe(2);
  expect(view.getUint32(24, true)).toBe(48_000);
  expect([...new Float32Array(file.buffer.slice(44))]).toEqual([
    0.5, -0.5, 0.25, -0.25,
  ]);
});
