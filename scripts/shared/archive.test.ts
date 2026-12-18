import fs from "node:fs";
import { expect, it, vi } from "vitest";
import { adqlText, askVizier, isTable } from "./archive.ts";

it("quotes text for an ADQL query, doubling the quotes inside it", () => {
  expect(adqlText("NGC 1499")).toBe("'NGC 1499'");
  expect(adqlText("NAME Barnard's Loop")).toBe("'NAME Barnard''s Loop'");
});

it("rejects empty answers and error pages but accepts a table with no matches", () => {
  expect(isTable(" \n")).toBe(false);
  expect(
    isTable("  <!DOCTYPE HTML><title>503 Service Unavailable</title>"),
  ).toBe(false);
  expect(isTable("source_id,dr3_source_id\n")).toBe(true);
});

it("replaces a cached VizieR timeout with the first valid mirror response", async () => {
  const timeout = "#INFO Error=Timeout";
  const answer =
    "Source\tmass50\n \tMsun\n----\t----\n3131243815503954305\t1.2";
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(timeout))
    .mockResolvedValueOnce(new Response(answer));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(fs, "existsSync").mockReturnValue(true);
  vi.spyOn(fs, "readFileSync").mockReturnValue(timeout);
  vi.spyOn(fs, "mkdirSync").mockReturnValue(undefined);
  const save = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
  try {
    expect(
      await askVizier("-source=I/354/starhorse2021&-out=Source,mass50"),
    ).toEqual([{ Source: "3131243815503954305", mass50: 1.2 }]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][1]).toBe(answer);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
