import { expect, it } from "vitest";
import { companionsInWords } from "./companions";
import { said, star } from "./test-helpers";

const inWords = (companions?: (string | null)[], kind?: string) =>
  companionsInWords({ gaia: "1", companions, kind });

it("names a star's companion, or only says it has one", () => {
  expect(inWords(["18 Aur B"])).toBe("It has a companion star, 18 Aur B.");
  expect(inWords([null])).toBe("It has a companion star.");
  expect(inWords()).toBeUndefined();
});

it("names several companions, and says when some have no name", () => {
  expect(inWords(["HD 1 B", "HD 1 C"])).toBe(
    "It has companion stars: HD 1 B and HD 1 C.",
  );
  expect(inWords(["HD 1 B", null])).toBe(
    "It has companion stars, including HD 1 B.",
  );
});

it("tells a companion apart from the pair that the star's kind describes", () => {
  expect(inWords(["16 Aur B"], "SB*")).toBe(
    "It has another companion star, 16 Aur B.",
  );
  expect(inWords(["HD 1 B"], "**")).toBe("It has a companion star, HD 1 B.");
});

it("leaves out an unnamed companion that the star's kind may already mention", () => {
  expect(inWords([null], "SB*")).toBeUndefined();
  expect(inWords([null], "**")).toBeUndefined();
});

it("writes a companion's Greek letter in Greek", () => {
  expect(inWords(["ksi Per"])).toContain("ξ Per");
});

it("puts the companion before what the star's kind means", () => {
  expect(said(star({ kind: "RG*", companions: ["HD 1 B"] })).context).toMatch(
    /^It has a companion star, HD 1 B\. .*red giant/,
  );
});
