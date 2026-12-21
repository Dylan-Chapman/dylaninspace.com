import { describe, expect, it } from "vitest";
import { hintActions, viewerGestures } from "./viewer-gestures";

const names = (actions: { name: string }[]) =>
  actions.map((action) => action.name);

describe("what each stage's hint lists", () => {
  const { photograph, depth } = viewerGestures(true);

  it("offers zooming and moving on the photograph, moving only once zoomed in", () => {
    const actions = hintActions(photograph);
    expect(names(actions)).toEqual(["zoom", "move"]);
    expect(actions.map((action) => action.whileZoomed)).toEqual([false, true]);
  });

  it("offers traveling and choosing a name on the trip in from the ground", () => {
    expect(names(hintActions(depth, "on-trip"))).toEqual(["travel", "name"]);
  });

  it("offers traveling, moving and choosing a star past the trip", () => {
    expect(names(hintActions(depth, "past-trip"))).toEqual([
      "travel",
      "move",
      "star",
    ]);
  });

  it("words each action with the card's gesture, and a touch screen's where it differs", () => {
    expect(hintActions(photograph)).toMatchInlineSnapshot(`
      [
        {
          "mouse": "Scroll to zoom",
          "name": "zoom",
          "touch": "Pinch or double-tap to zoom",
          "whileZoomed": false,
        },
        {
          "mouse": "Drag to move",
          "name": "move",
          "touch": "Drag to move",
          "whileZoomed": true,
        },
      ]
    `);
    expect(hintActions(depth, "past-trip")).toMatchInlineSnapshot(`
      [
        {
          "mouse": "Scroll to travel",
          "name": "travel",
          "touch": "Pinch to travel",
          "whileZoomed": false,
        },
        {
          "mouse": "Drag to move",
          "name": "move",
          "touch": "Drag to move",
          "whileZoomed": true,
        },
        {
          "mouse": "Click a star or object",
          "name": "star",
          "touch": "Tap a star or object",
          "whileZoomed": false,
        },
      ]
    `);
  });
});

describe("what the card lists", () => {
  it("lists clicking an object on the photograph only when it has objects", () => {
    const mouse = (objects: boolean) =>
      viewerGestures(objects).photograph.map((gesture) => gesture.mouse);
    expect(mouse(true)).toContain("Click an object");
    expect(mouse(false)).not.toContain("Click an object");
  });

  it("says objects can be chosen in the 3D view only when there are some", () => {
    const choosing = (objects: boolean) =>
      viewerGestures(objects).depth.find(
        (gesture) => gesture.hint?.name === "star",
      )!;
    expect(choosing(true).mouse).toMatch(/object/);
    expect(choosing(true).hint?.touch).toMatch(/object/);
    expect(choosing(false).mouse).not.toMatch(/object/);
    expect(choosing(false).hint?.touch).not.toMatch(/object/);
  });
});
