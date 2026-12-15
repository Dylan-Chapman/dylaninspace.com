import { expect, it } from "vitest";
import { adqlText } from "./archive.ts";

it("quotes text for an ADQL query, doubling the quotes inside it", () => {
  expect(adqlText("NGC 1499")).toBe("'NGC 1499'");
  expect(adqlText("NAME Barnard's Loop")).toBe("'NAME Barnard''s Loop'");
});
