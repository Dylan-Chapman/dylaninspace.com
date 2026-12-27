import { expect, it } from "vitest";
import { placeObjectNames } from "./place-object-names";

const area = { width: 600, height: 400 };

/** A name 100 pixels wide and 20 high beside a ring of a radius. */
function name(x: number, y: number, radius: number) {
  const text = { textContent: "NGC 1", offsetWidth: 100, offsetHeight: 20 };
  const label = {
    querySelector: () => text,
    toggleAttribute: () => false,
    dataset: {},
  } as unknown as HTMLElement;
  return { label, x, y, halfWidth: radius, halfHeight: radius };
}

it("moves a name aside rather than hide another's small ring", () => {
  const galaxy = name(300, 200, 50);
  const star = name(270, 130, 8);
  expect(placeObjectNames([galaxy], area)[0].align).toBe("middle");
  expect(placeObjectNames([galaxy, star], area)[0].align).toBe("start");
});

it("lets a name cross a large ring, which still shows around it", () => {
  const [inside] = placeObjectNames(
    [name(300, 200, 8), name(300, 200, 120)],
    area,
  );
  expect(inside).toMatchObject({ side: "above", align: "middle" });
});
