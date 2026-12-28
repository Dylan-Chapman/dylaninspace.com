import { describe, expect, it } from "vitest";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { frontMatterOf, momentAt, withUnsaved } from "./picked-moments";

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

describe("after the entry changes", () => {
  const [old, pasted, waiting] = [1, 2, 3].map((at) => ({
    at,
    frequency: 1000,
    label: `Sound ${at}`,
  }));

  it("keeps the marks that haven't been pasted yet", () => {
    const draft = { marked: [old, pasted, waiting], before: [old] };
    expect(withUnsaved([old, pasted], draft)).toEqual([old, pasted, waiting]);
  });

  it("leaves out a moment removed from the entry", () => {
    const draft = { marked: [old, waiting], before: [old] };
    expect(withUnsaved([], draft)).toEqual([waiting]);
  });
});

it("is written ready to paste under the entry's moments", () => {
  const label = "Two calls: one near, one far";
  expect(frontMatterOf({ at: 19.33, frequency: 6300, label })).toBe(
    `  - at: 19.33
    frequency: 6300
    label: "Two calls: one near, one far"`,
  );
});

it("reminds you to say what is heard", () => {
  const lines = frontMatterOf({ at: 1.84, frequency: 5510, label: " " });
  expect(lines).toContain("label: What is heard");
});
