import { expect, it } from "vitest";
import { panelHeights } from "./panel-height";

it("leaves a glimpse of the details under a short summary", () => {
  expect(panelHeights(800, 20, 140, 900)).toEqual({
    collapsed: 168,
    expanded: 380,
    scrollable: false,
  });
});

it("lets a long summary scroll without shrinking when the details open", () => {
  expect(panelHeights(568, 20, 350, 900)).toEqual({
    collapsed: 264,
    expanded: 264,
    scrollable: true,
  });
});

it("never expands past the end of the content", () => {
  expect(panelHeights(800, 20, 120, 240).expanded).toBe(240);
});
