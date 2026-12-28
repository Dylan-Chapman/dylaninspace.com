import { describe, expect, it } from "vitest";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { frontMatterOf, momentAt, viewStart } from "./picked-moments";

describe("the seconds in view", () => {
  it("have the time being played in the middle", () => {
    expect(viewStart(30, 10, 60)).toBe(25);
  });

  it("stop at the recording's ends", () => {
    expect(viewStart(2, 10, 60)).toBe(0);
    expect(viewStart(59, 10, 60)).toBe(50);
  });

  it("start at the beginning of a recording shorter than the view", () => {
    expect(viewStart(3, 10, 6)).toBe(0);
  });
});

describe("a picked moment", () => {
  it("is rounded to a hundredth of a second and to 10 Hz", () => {
    const point = { time: 19.3349, frequency: heightOfFrequency(6304) };
    expect(momentAt(point, 60)).toEqual({ at: 19.33, frequency: 6300 });
  });

  it("stays inside the recording and the frequencies shown", () => {
    expect(momentAt({ time: 60, frequency: 0 }, 60)).toEqual({
      at: 59.99,
      frequency: 50,
    });
    expect(momentAt({ time: -1, frequency: 1 }, 60)).toEqual({
      at: 0,
      frequency: 16_000,
    });
  });
});

it("lists the moments in order, ready to paste into the entry", () => {
  const moments = [
    { at: 19.33, frequency: 6300, label: "Two calls: one near, one far" },
    { at: 1.84, frequency: 5510, label: "" },
  ];
  expect(frontMatterOf(moments)).toMatchInlineSnapshot(`
    "moments:
      - at: 1.84
        frequency: 5510
        label: What is heard
      - at: 19.33
        frequency: 6300
        label: "Two calls: one near, one far""
  `);
});
