import { expect, it } from "vitest";
import { parse } from "yaml";
import { newEntry } from "./new-entry.ts";

const frontmatterOf = (slug: string, recorded = new Date(2026, 11, 19)) =>
  parse(
    newEntry({ slug, recorded, shared: new Date(2026, 11, 20) }).split(
      "---\n",
    )[1],
  );

it("names the entry and its audio after its folder", () => {
  expect(frontmatterOf("the-creek-at-dawn")).toMatchObject({
    title: "The creek at dawn",
    audio: "./the-creek-at-dawn.mp3",
  });
});

it("keeps a title that looks like a number as text", () => {
  expect(frontmatterOf("1984").title).toBe("1984");
});

it("gives the day it was recorded where the script is run, even late at night", () => {
  const lateEvening = new Date(2026, 0, 5, 23, 30);
  expect(frontmatterOf("owls", lateEvening).recorded).toBe("2026-01-05");
});

it("starts as a draft", () => {
  expect(frontmatterOf("owls").draft).toBe(true);
});
