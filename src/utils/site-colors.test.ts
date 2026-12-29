import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLAY,
  DUSK,
  INK,
  NEUTRAL_SKY,
  NIGHT_DARKEST,
  ROSE,
  SKY,
  STARLIGHT,
  STARLIGHT_MUTED,
} from "./site-colors";

const css = readFileSync(new URL("../css/style.css", import.meta.url), "utf8");

function token(name: string, within = css) {
  return within.match(
    new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, "i"),
  )?.[1];
}

const neutralRule = css.match(/\.night-neutral\s*\{[^}]*\}/)?.[0] ?? "";

describe("the written-out colors match the stylesheet", () => {
  it.each([
    ["ink-900", INK],
    ["starlight", STARLIGHT],
    ["rose-200", ROSE],
    ["clay-400", CLAY],
    ["night-900", SKY],
    ["night-950", NIGHT_DARKEST],
    ["dusk-400", DUSK],
    ["starlight-muted", STARLIGHT_MUTED],
  ])("--color-%s is %s", (name, color) => {
    expect(token(name)).toBe(color);
  });

  it("the gray sky is night-950 in .night-neutral", () => {
    expect(token("night-950", neutralRule)).toBe(NEUTRAL_SKY);
  });
});
