import { expect, it } from "vitest";
import { adqlText, isTable } from "./archive.ts";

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
