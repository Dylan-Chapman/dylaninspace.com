import { describe, expect, it } from "vitest";
import { fitCanvas, placedOnCanvas } from "./stage-on-canvas";

// Where a point in clip space lands after the matrix, as WebGL would place it.
function moved(matrix: number[], [x, y]: [number, number]) {
  const w = matrix[3] * x + matrix[7] * y + matrix[15];
  return [
    (matrix[0] * x + matrix[4] * y + matrix[12]) / w,
    (matrix[1] * x + matrix[5] * y + matrix[13]) / w,
  ];
}

describe("placedOnCanvas", () => {
  it("leaves the view as it is on a canvas the stage's size", () => {
    const matrix = placedOnCanvas(
      { left: 0, top: 0, clientWidth: 800, clientHeight: 600 },
      800,
      600,
    );
    expect(moved(matrix, [-1, 1])).toEqual([-1, 1]);
    expect(moved(matrix, [0.5, -0.25])).toEqual([0.5, -0.25]);
  });

  it("puts the stage's corners on its corners on a larger canvas", () => {
    // A 1000 by 800 canvas, with a bar 50 pixels tall across its top and
    // another 50 across its bottom, and a panel 400 wide down its right side.
    const matrix = placedOnCanvas(
      { left: 0, top: 50, clientWidth: 600, clientHeight: 700 },
      1000,
      800,
    );
    const [left, top] = moved(matrix, [-1, 1]);
    const [right, bottom] = moved(matrix, [1, -1]);
    expect(left).toBeCloseTo(-1);
    expect(top).toBeCloseTo(0.875);
    expect(right).toBeCloseTo(0.2);
    expect(bottom).toBeCloseTo(-0.875);
  });
});

describe("fitCanvas", () => {
  // A canvas that counts how often its pixels are resized, which clears it.
  function canvasOf(clientWidth: number, clientHeight: number) {
    let [width, height, resized] = [300, 150, 0];
    return {
      clientWidth,
      clientHeight,
      get width() {
        return width;
      },
      set width(to) {
        [width, resized] = [to, resized + 1];
      },
      get height() {
        return height;
      },
      set height(to) {
        [height, resized] = [to, resized + 1];
      },
      get resized() {
        return resized;
      },
    };
  }

  it("gives the canvas a pixel for each pixel of the screen, rounded", () => {
    const canvas = canvasOf(801, 600);
    fitCanvas(canvas, 1.5);
    expect([canvas.width, canvas.height]).toEqual([1202, 900]);
  });

  it("leaves a canvas that already fits alone, so it isn't cleared", () => {
    const canvas = canvasOf(800, 600);
    fitCanvas(canvas, 2);
    fitCanvas(canvas, 2);
    expect(canvas.resized).toBe(2);
  });
});
