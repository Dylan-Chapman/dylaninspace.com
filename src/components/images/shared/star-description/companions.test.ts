import { describe, expect, it } from "vitest";
import type { Companion } from "@/utils/stars";
import { companionsSentence } from "./companions";
import { textOf } from "./sentences";

const at = { ra: 79.85, dec: 33.98 };
const sentence = (companions?: Companion[], kind?: string) =>
  companionsSentence({ gaia: "1", companions, kind });
const inWords = (companions?: Companion[], kind?: string) => {
  const parts = sentence(companions, kind);
  return parts && textOf(parts);
};
const links = (companions: Companion[], kind?: string) =>
  sentence(companions, kind)
    ?.filter((part) => part.at)
    .map((part) => part.text);

describe("a star's companions in words", () => {
  it("names a star's companion, or only says it has one", () => {
    expect(inWords([{ name: "18 Aur B", at }])).toBe(
      "It has a companion star, 18 Aur B.",
    );
    expect(inWords([{ at }])).toBe("It has a companion star.");
    expect(inWords()).toBeUndefined();
  });

  it("lists several companions, the ones with names first", () => {
    expect(inWords([{ at }, { name: "HD 1 B", at }, {}])).toBe(
      "It has three companion stars: HD 1 B, one without a common name, and one not shown here.",
    );
  });

  it("says which companions are red dwarfs", () => {
    const small = { at, redDwarf: true };
    expect(inWords([{ name: "HD 46375B", ...small }])).toBe(
      "It has a companion star, HD 46375B, a red dwarf.",
    );
    expect(inWords([small])).toBe("It has a companion star, a red dwarf.");
    expect(inWords([{ name: "HD 1", at }, small])).toBe(
      "It has two companion stars: HD 1 and a red dwarf without a common name.",
    );
    const pair = companionsSentence(
      { gaia: "1", companions: [small] },
      { redDwarf: true },
    );
    expect(textOf(pair!)).toBe("It has a companion star, another red dwarf.");
  });

  it("tells a companion apart from the pair that the star's kind describes", () => {
    expect(inWords([{ name: "16 Aur B", at }], "SB*")).toBe(
      "It has another companion star, 16 Aur B.",
    );
    expect(inWords([{ name: "HD 1 B", at }], "**")).toBe(
      "It has a companion star, HD 1 B.",
    );
  });

  it("leaves out a companion that isn't shown when the star's kind may already mention it", () => {
    expect(inWords([{}], "SB*")).toBeUndefined();
    expect(inWords([{}], "**")).toBeUndefined();
    expect(inWords([{ at }], "SB*")).toBe("It has another companion star.");
  });

  it("writes a companion's Greek letter in Greek", () => {
    expect(inWords([{ name: "ksi Per", at }])).toContain("ξ Per");
  });
});

describe("links to a star's companions", () => {
  it("links a companion's name, or the words for one without a name", () => {
    expect(links([{ name: "18 Aur B", at }])).toEqual(["18 Aur B"]);
    expect(links([{ at }])).toEqual(["a companion star"]);
    expect(links([{ name: "HD 1 B", at }, { at }])).toEqual([
      "HD 1 B",
      "one without a common name",
    ]);
  });

  it("links nothing for a companion that isn't shown", () => {
    expect(links([{}])).toEqual([]);
  });
});
