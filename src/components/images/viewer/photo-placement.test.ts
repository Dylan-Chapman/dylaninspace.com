import { describe, expect, it } from "vitest";
import {
  clampScale,
  isClosest,
  isWhole,
  keptInView,
  scaleAfterResize,
  switchedScale,
  zoomedAround,
  zoomLimits,
} from "./photo-placement";

// A 6000 by 4000 photograph, in a viewer on a laptop with a 1440 by 780 stage.
const photo = { width: 6000, height: 4000 };
const stage = { width: 1440, height: 780 };

describe("how far the photograph can zoom", () => {
  it("fits the whole photograph on the stage", () => {
    const { fit } = zoomLimits(photo, stage, 2);
    expect(photo.width * fit).toBeLessThanOrEqual(stage.width);
    expect(photo.height * fit).toBeCloseTo(stage.height);
  });

  it("measures actual size in the screen's own pixels", () => {
    expect(zoomLimits(photo, stage, 1).actual).toBe(1);
    expect(zoomLimits(photo, stage, 2).actual).toBe(0.5);
  });

  it("doesn't enlarge a small photograph past its actual size to fit it", () => {
    const small = { width: 400, height: 300 };
    expect(zoomLimits(small, stage, 1).fit).toBe(1);
  });

  it("never shows the photograph smaller than the page did", () => {
    const small = { width: 400, height: 300 };
    // The page shows it at twice its actual size.
    expect(zoomLimits(small, stage, 1, 2).fit).toBe(2);
    // But no larger than fits on the stage.
    expect(zoomLimits(small, stage, 1, 3).fit).toBe(2.6);
  });

  it("zooms to five times the actual size at most", () => {
    expect(zoomLimits(photo, stage, 2).closest).toBe(2.5);
  });

  it("zooms no further than the whole photograph when that's larger", () => {
    const small = { width: 400, height: 300 };
    const limits = zoomLimits(small, { width: 4000, height: 3000 }, 1, 8);
    expect(limits.closest).toBe(limits.fit);
  });

  it("keeps a scale between the whole photograph and the closest it can zoom", () => {
    const limits = zoomLimits(photo, stage, 2);
    expect(clampScale(0.01, limits)).toBe(limits.fit);
    expect(clampScale(5, limits)).toBe(limits.closest);
    expect(clampScale(0.5, limits)).toBe(0.5);
  });

  it("counts a scale a hair off the limits as at them", () => {
    const limits = zoomLimits(photo, stage, 2);
    expect(isWhole(limits.fit * 1.0005, limits)).toBe(true);
    expect(isWhole(limits.fit * 1.01, limits)).toBe(false);
    expect(isClosest(limits.closest * 0.9995, limits)).toBe(true);
    expect(isClosest(limits.closest * 0.99, limits)).toBe(false);
  });
});

describe("the zoom after the stage changes size", () => {
  const limits = zoomLimits(photo, stage, 2);

  it("keeps a photograph shown whole fitted to the stage", () => {
    expect(scaleAfterResize({ scale: 0.1, whole: true }, stage, limits)).toBe(
      limits.fit,
    );
  });

  it("keeps a closer look as it is, as far as the new size allows", () => {
    const closeUp = { scale: 0.4, whole: false };
    expect(scaleAfterResize(closeUp, stage, limits)).toBe(0.4);
    const barely = { scale: 0.05, whole: false };
    expect(scaleAfterResize(barely, stage, limits)).toBe(limits.fit);
  });

  it("changes nothing while another view hides the stage", () => {
    const hidden = { width: 0, height: 0 };
    const none = zoomLimits(photo, hidden, 2);
    for (const whole of [true, false])
      expect(
        scaleAfterResize({ scale: 0.4, whole }, hidden, none),
      ).toBeUndefined();
  });
});

describe("switching the zoom", () => {
  it("goes back to the whole photograph from a closer look", () => {
    const limits = zoomLimits(photo, stage, 2);
    expect(switchedScale(0.7, limits)).toBe(limits.fit);
  });

  it("goes from the whole photograph to its actual size", () => {
    const limits = zoomLimits(photo, stage, 2);
    expect(switchedScale(limits.fit, limits)).toBe(limits.actual);
  });

  it("goes to twice the actual size when the whole photograph is nearly at it", () => {
    const limits = zoomLimits({ width: 1600, height: 900 }, stage, 1);
    expect(limits.actual / limits.fit).toBeLessThan(1.5);
    expect(switchedScale(limits.fit, limits)).toBe(limits.actual * 2);
  });
});

describe("zooming around a point", () => {
  it("keeps the point of the photograph under the pointer still", () => {
    const before = { scale: 0.2, x: 120, y: -40 };
    const pointer = { x: 700, y: 300 };
    const after = zoomedAround(before, 0.6, pointer);
    const under = (p: typeof before) => ({
      x: (pointer.x - p.x) / p.scale,
      y: (pointer.y - p.y) / p.scale,
    });
    expect(after.scale).toBe(0.6);
    expect(under(after).x).toBeCloseTo(under(before).x);
    expect(under(after).y).toBeCloseTo(under(before).y);
  });
});

describe("keeping the photograph in view", () => {
  it("centers a photograph smaller than the stage", () => {
    const placed = keptInView({ scale: 0.1, x: -500, y: 900 }, photo, stage);
    expect(placed).toEqual({ scale: 0.1, x: 420, y: 190 });
  });

  it("leaves no gap at the edges of a photograph larger than the stage", () => {
    // At actual size on a screen with one pixel per CSS pixel.
    const tooFarRight = keptInView({ scale: 1, x: 300, y: 200 }, photo, stage);
    expect(tooFarRight).toMatchObject({ x: 0, y: 0 });
    const tooFarLeft = keptInView(
      { scale: 1, x: -9000, y: -9000 },
      photo,
      stage,
    );
    expect(tooFarLeft).toMatchObject({ x: 1440 - 6000, y: 780 - 4000 });
  });

  it("leaves a photograph that already fills the stage where it is", () => {
    const placed = { scale: 1, x: -2000, y: -1500 };
    expect(keptInView(placed, photo, stage)).toEqual(placed);
  });

  it("centers along one side and keeps the other where it is", () => {
    // A panorama, shown 1800 wide and 400 tall: wider than the stage but not as tall.
    const panorama = { width: 9000, height: 2000 };
    const placed = keptInView({ scale: 0.2, x: -100, y: 0 }, panorama, stage);
    expect(placed).toEqual({ scale: 0.2, x: -100, y: 190 });
  });
});
