import { describe, expect, it } from "vitest";
import { fileFor, smallerCopies } from "./photo-files";

describe("smallerCopies", () => {
  it("makes every copy well under the full size", () => {
    expect(smallerCopies(9188)).toEqual([2048, 4096]);
    expect(smallerCopies(12000)).toEqual([2048, 4096, 8192]);
  });

  it("skips a copy nearly as large as the full-size file", () => {
    expect(smallerCopies(4585)).toEqual([2048]);
  });

  it("makes none of a photograph that's already small", () => {
    expect(smallerCopies(2000)).toEqual([]);
  });
});

describe("fileFor", () => {
  const files = [
    { src: "small", longest: 2048 },
    { src: "medium", longest: 4096 },
    { src: "full", longest: 9188 },
  ];

  it("picks the smallest file with enough pixels", () => {
    expect(fileFor(files, 1500).src).toBe("small");
    expect(fileFor(files, 2048).src).toBe("small");
    expect(fileFor(files, 2100).src).toBe("medium");
  });

  it("picks the full-size file when nothing has enough pixels", () => {
    expect(fileFor(files, 20000).src).toBe("full");
  });
});
