/** Which of what's worth finding the 3D view goes through. */
import { expect, it } from "vitest";
import { depthPicks } from "./depth-picks";

const pick = (name: string, photographOnly?: boolean) => ({
  name,
  why: `${name} is worth finding.`,
  objects: [name],
  stars: [],
  photographOnly,
});

function going(names: Parameters<typeof depthPicks>[1]) {
  const viewer = {
    toggleAttribute() {},
    focus() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  } as unknown as HTMLElement;
  const outline = { x: 0, y: 0, rx: 1, ry: 1, rotation: 0 };
  const objects = names.map(({ name }) => ({ name, outline }));
  let chosen = -1;
  const picks = depthPicks(viewer, names, {
    choices: { objectOf: (choice: number) => choice },
    objects,
    choicesIn: ({ name }: { name: string }) => [
      objects.findIndex((object) => object.name === name),
    ],
    around: {
      travel: { alongAt: () => 0 },
      projection: { photoPixelsPerPixel: () => 1, nebula: 1 },
      stage: { clientWidth: 1, clientHeight: 1 },
    },
    chosen: () => chosen,
    choose: (choice: number) => (chosen = choice),
    flyTo() {},
    highlight() {},
  } as unknown as Parameters<typeof depthPicks>[2]);
  picks.use(true);
  return { picks, chosen: () => chosen };
}

it("goes past one that's only on the photograph, and numbers the rest without it", () => {
  const { picks, chosen } = going([
    pick("A star"),
    pick("A jet", true),
    pick("A cloud"),
  ]);
  picks.step(1);
  expect(chosen()).toBe(0);
  picks.step(1);
  expect(chosen()).toBe(2);
  expect(picks.about(chosen())).toMatchObject({ number: 2, of: 2 });
  picks.step(1);
  expect(chosen()).toBe(-1);
});

it("never starts when there's nothing it can show", () => {
  expect(going([pick("A jet", true)]).picks.active).toBe(false);
});
