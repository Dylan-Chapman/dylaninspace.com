import { describe, expect, it } from "vitest";
import { printedObjects, shareInside } from "./printed-objects";

const circle = (x: number, y: number, r: number) => ({
  x,
  y,
  rx: r,
  ry: r,
  rotation: 0,
});

describe("shareInside", () => {
  it("is all of an outline inside another and none of one far from it", () => {
    expect(shareInside(circle(100, 100, 10), circle(100, 100, 50))).toBe(1);
    expect(shareInside(circle(100, 100, 10), circle(500, 500, 50))).toBe(0);
  });

  it("is about half of an outline whose middle is on the other's edge", () => {
    const share = shareInside(circle(150, 100, 10), circle(100, 100, 50));
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.6);
  });

  it("follows a turned outline", () => {
    const long = { x: 100, y: 100, rx: 60, ry: 5, rotation: 90 };
    expect(shareInside(circle(100, 130, 3), long)).toBe(1);
    expect(shareInside(circle(130, 100, 3), long)).toBe(0);
  });
});

describe("printedObjects", () => {
  // As on the Flaming Star's photograph, 8,588 pixels wide.
  const width = 8588;
  const main = {
    name: "Flaming Star Nebula",
    main: true,
    outline: circle(1890, 3400, 2500),
  };
  const ic410 = {
    name: "IC 410",
    main: false,
    outline: circle(4720, 1540, 1600),
  };
  const ngc1893 = {
    name: "NGC 1893",
    main: false,
    outline: circle(4521, 1596, 584),
  };
  const ngc1931 = {
    name: "NGC 1931",
    main: false,
    outline: circle(8200, 2560, 330),
  };

  it("leaves out an object mostly inside a larger one's outline", () => {
    expect(printedObjects([main, ic410, ngc1893, ngc1931], width)).toEqual([
      main,
      ic410,
      ngc1931,
    ]);
  });

  it("leaves out an object too small to show in a print", () => {
    const smudge = {
      name: "NGC 5477",
      main: false,
      outline: circle(1178, 334, 13),
    };
    const pinwheel = {
      name: "Pinwheel Galaxy",
      main: true,
      outline: circle(947, 733, 234),
    };
    expect(printedObjects([pinwheel, smudge], 2000)).toEqual([pinwheel]);
  });

  it("always prints the photographed object", () => {
    const small = { ...ngc1893, main: true };
    expect(printedObjects([small, ic410], width)).toEqual([small, ic410]);
  });
});
