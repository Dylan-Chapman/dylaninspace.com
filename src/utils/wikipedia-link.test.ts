/** How a Wikipedia link reads beside the object's name. */
import { describe, expect, it } from "vitest";
import { wikipediaLink } from "./wikipedia-link";

describe("a Wikipedia link", () => {
  it("uses the article's title when the panel calls the star by another name", () => {
    expect(wikipediaLink("69 Orionis", "f¹ Ori")).toEqual({
      href: "https://en.wikipedia.org/wiki/69_Orionis",
      label: "69 Orionis on Wikipedia",
    });
  });
  it("leaves out a title the panel already gives", () => {
    expect(wikipediaLink("NGC 5474", "NGC 5474").label).toBe("Wikipedia");
  });
  it("leaves out the word that tells articles of the same name apart", () => {
    expect(wikipediaLink("Elephant trunk (astronomy)")).toEqual({
      href: "https://en.wikipedia.org/wiki/Elephant_trunk_(astronomy)",
      label: "Elephant trunk on Wikipedia",
    });
  });
  it("uses a curly apostrophe on the page and keeps Wikipedia's spelling in the address", () => {
    expect(wikipediaLink("Lower's Nebula")).toEqual({
      href: "https://en.wikipedia.org/wiki/Lower's_Nebula",
      label: "Lower’s Nebula on Wikipedia",
    });
  });
});
