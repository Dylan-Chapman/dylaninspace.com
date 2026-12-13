import { describe, expect, it } from "vitest";
import type { PlateSolve } from "@/utils/stars";
import {
  NEAREST_MARK,
  projectionFor,
  shareAheadOfReader,
  type StageSize,
} from "./projection";
import { travelFor } from "./travel";

// A photograph of the Rosette Nebula, 3,000 by 2,000 pixels, at about 2
// arcseconds a pixel, turned 12° from north, with y increasing down the
// photograph.
const width = 3000;
const height = 2000;
const scale = 2 / 3600;
const turn = (12 * Math.PI) / 180;
const plateSolve: PlateSolve = {
  CRPIX1: 1480.5,
  CRPIX2: 1020.5,
  CRVAL1: 98.0,
  CRVAL2: 4.9,
  CD1_1: -scale * Math.cos(turn),
  CD1_2: scale * Math.sin(turn),
  CD2_1: scale * Math.sin(turn),
  CD2_2: -scale * Math.cos(turn),
};
const nebula = 5200;
const photographed = { plateSolve, width, height, distance: nebula };

// A stage 800 by 600 pixels on the page, on a screen with two pixels of the
// canvas to each pixel of the page. It's wider than the photograph for its
// height, so from Earth the photograph fills its width and leaves room above
// and below.
const canvas: StageSize = {
  clientWidth: 800,
  clientHeight: 600,
  width: 1600,
  height: 1200,
};

const travel = travelFor(nebula, 28_000);
const projection = projectionFor(photographed, canvas, travel);

// Where a point appears on the photograph, as seen from a spot: where it
// appears on the stage, turned back into the photograph's pixels.
function seenOnPhotograph(
  point: number[],
  spot: { along: number; x: number; y: number },
) {
  const { eye, aim } = projection.camera(spot);
  const [x, y] = projection.within(spot.along, spot.x, spot.y);
  const [right, down] = projection.onStage(point, eye, aim, spot.along);
  const scale = projection.photoPixelsPerPixel(spot.along);
  return [x + right * scale, y + down * scale];
}

const fromEarth = { along: 0, x: width / 2, y: height / 2 };

describe("from Earth", () => {
  const pixels = [
    [width / 2, height / 2],
    [plateSolve.CRPIX1, plateSolve.CRPIX2],
    [0, 0],
    [width, 0],
    [212.4, 1873.9],
    [2999.5, 1500.25],
  ];

  it("shows every star where the photograph has it, whatever its distance", () => {
    for (const [x, y] of pixels) {
      for (const distance of [8, 140, 1800, nebula, 9300, 60_000]) {
        const point = projection.place(x, y, distance);
        const [seenX, seenY] = seenOnPhotograph(point, fromEarth);
        expect(seenX).toBeCloseTo(x, 6);
        expect(seenY).toBeCloseTo(y, 6);
      }
    }
  });

  it("shows the photograph's plane where the photograph has it", () => {
    for (const [x, y] of pixels) {
      const [seenX, seenY] = seenOnPhotograph(
        projection.onPlane(x, y),
        fromEarth,
      );
      expect(seenX).toBeCloseTo(x, 6);
      expect(seenY).toBeCloseTo(y, 6);
    }
  });

  it("can't move sideways, so the photograph always looks as it was taken", () => {
    const asked = { along: 0, x: 100, y: 1900 };
    expect(projection.within(asked.along, asked.x, asked.y)).toEqual([
      width / 2,
      height / 2,
    ]);
  });

  it("can't be dragged", () => {
    expect(projection.canMoveSideways(0)).toBe(false);
  });

  it("fits the whole photograph on the stage", () => {
    const shown = projection.photoPixelsPerPixel(0);
    expect(canvas.clientWidth * shown).toBeCloseTo(width, 6);
    expect(canvas.clientHeight * shown).toBeGreaterThanOrEqual(height);
  });
});

describe("placing stars", () => {
  it("puts a star at its own distance from Earth", () => {
    const point = projection.place(410, 1733, 2870);
    expect(Math.hypot(...point)).toBeCloseTo(2870, 6);
  });

  it("puts a star at the object's distance on the photograph's plane at the middle of the photograph", () => {
    const [x, y, z] = projection.place(
      plateSolve.CRPIX1,
      plateSolve.CRPIX2,
      nebula,
    );
    expect([x, y, z]).toEqual(
      projection.onPlane(plateSolve.CRPIX1, plateSolve.CRPIX2),
    );
  });
});

describe("moving sideways", () => {
  // The stage's corners, in the photograph's pixels, as seen from a spot.
  function stageCorners(along: number, x: number, y: number) {
    const [middleX, middleY] = projection.within(along, x, y);
    const scale = projection.photoPixelsPerPixel(along);
    const halfWidth = (canvas.clientWidth / 2) * scale;
    const halfHeight = (canvas.clientHeight / 2) * scale;
    return {
      left: middleX - halfWidth,
      right: middleX + halfWidth,
      top: middleY - halfHeight,
      bottom: middleY + halfHeight,
      middleY,
      halfHeight,
    };
  }

  it("keeps the photograph covering the stage wherever the reader asks to go", () => {
    for (const along of [0.2, 0.5, 0.8, 1]) {
      for (const [x, y] of [
        [-4000, -4000],
        [0, 0],
        [width, height],
        [width / 2, 0],
        [9000, height / 2],
        [700, 1300],
      ]) {
        const { left, right, top, bottom, halfHeight } = stageCorners(
          along,
          x,
          y,
        );
        expect(left).toBeGreaterThanOrEqual(-1e-9);
        expect(right).toBeLessThanOrEqual(width + 1e-9);
        if (halfHeight * 2 <= height) {
          expect(top).toBeGreaterThanOrEqual(-1e-9);
          expect(bottom).toBeLessThanOrEqual(height + 1e-9);
        }
      }
    }
  });

  it("keeps the photograph centered in a direction where it's smaller than the stage", () => {
    const along = 0.1;
    const { halfHeight, middleY } = stageCorners(along, width / 2, 0);
    expect(halfHeight * 2).toBeGreaterThan(height);
    expect(middleY).toBe(height / 2);
  });

  it("goes where the reader asks when that keeps the photograph covering the stage", () => {
    expect(projection.within(0.9, 1300, 900)).toEqual([1300, 900]);
  });
});

describe("moving sideways on the way to a galaxy", () => {
  const galaxy = 21_000_000;
  const galaxyTravel = travelFor(galaxy, 45_000);
  const galaxyProjection = projectionFor(
    { ...photographed, distance: galaxy },
    canvas,
    galaxyTravel,
  );
  const alongAt = galaxyTravel.alongAt;

  it("stays on the line to the photograph's middle among the stars", () => {
    const along = alongAt(galaxyTravel.starsPassed - 1);
    expect(galaxyProjection.within(along, 0, 0)).toEqual([
      width / 2,
      height / 2,
    ]);
    expect(galaxyProjection.canMoveSideways(along)).toBe(false);
  });

  it("moves sideways once past the stars, as the photograph grows", () => {
    const along = alongAt(galaxy / 2);
    const [x, y] = galaxyProjection.within(along, 0, 0);
    expect(x).toBeLessThan(width / 2);
    expect(y).toBeLessThan(height / 2);
    expect(galaxyProjection.canMoveSideways(along)).toBe(true);
  });

  it("still moves as far as keeping a chosen star on the stage needs", () => {
    const along = alongAt(20_000);
    const star = galaxyProjection.place(2900, 1000, 30_000);
    const [x] = galaxyProjection.nearestMiddleKeeping(star, {
      along,
      x: width / 2,
      y: height / 2,
    });
    expect(x).toBeGreaterThan(width / 2);
    const [keptX] = galaxyProjection.within(along, x, height / 2, star);
    expect(keptX).toBeCloseTo(x, 9);
  });
});

describe("keeping a chosen star on the stage", () => {
  // The same photograph on a stage narrowed by the panel beside it, so the
  // photograph fills its width from Earth.
  const narrowed: StageSize = {
    clientWidth: 480,
    clientHeight: 600,
    width: 960,
    height: 1200,
  };
  const projectionWith = () => projectionFor(photographed, narrowed, travel);
  // 2,000 light-years from Earth, near a star 100 light-years further on,
  // just past the photograph's right edge.
  const along = travel.alongAt(2000);
  const nearEdge = (p: ReturnType<typeof projectionWith>) =>
    p.place(3050, 1000, 2100);
  // How far from the middle of the stage a point appears, in pixels.
  const onStageFrom = (
    p: ReturnType<typeof projectionWith>,
    point: number[],
    spot: { along: number; x: number; y: number },
  ) => {
    const { eye, aim } = p.camera(spot);
    return p.onStage(point, eye, aim, spot.along);
  };
  // Where the view stops when the reader asks to go far to the right.
  const rightmost = (
    p: ReturnType<typeof projectionWith>,
    kept?: number[],
    at = along,
  ) => p.within(at, 1e6, 1000, kept)[0];

  it("keeps a star 48 pixels inside the stage's edges at either end of the middles it allows", () => {
    const p = projectionWith();
    const star = nearEdge(p);
    const [[left, right], [top, bottom]] = p.middlesKeeping(star, along)!;
    const at = (x: number, y: number) => onStageFrom(p, star, { along, x, y });
    expect(at(left, top)[0]).toBeCloseTo(240 - 48, 6);
    expect(at(right, top)[0]).toBeCloseTo(-(240 - 48), 6);
    expect(at(left, top)[1]).toBeCloseTo(300 - 48, 6);
    expect(at(left, bottom)[1]).toBeCloseTo(-(300 - 48), 6);
  });

  it("keeps nothing that isn't ahead of the reader", () => {
    const p = projectionWith();
    expect(p.middlesKeeping(p.place(2000, 1000, 1500), along)).toBe(undefined);
  });

  it("moves the view as little as brings the star onto the stage", () => {
    const p = projectionWith();
    const star = nearEdge(p);
    const [[left], [top, bottom]] = p.middlesKeeping(star, along)!;
    expect(
      p.nearestMiddleKeeping(star, { along, x: left - 100, y: 1000 }),
    ).toEqual([left, 1000]);
    expect(p.nearestMiddleKeeping(star, { along, x: left, y: -1e6 })).toEqual([
      left,
      top,
    ]);
    expect(p.nearestMiddleKeeping(star, { along, x: left, y: 1e6 })).toEqual([
      left,
      bottom,
    ]);
  });

  it("doesn't move the view for a star already on the stage, or one that isn't ahead", () => {
    const p = projectionWith();
    const [[left]] = p.middlesKeeping(nearEdge(p), along)!;
    const spot = { along, x: left + 10, y: 1000 };
    expect(p.nearestMiddleKeeping(nearEdge(p), spot)).toEqual([
      left + 10,
      1000,
    ]);
    expect(
      p.nearestMiddleKeeping(p.place(2000, 1000, 1500), { along, x: 0, y: 0 }),
    ).toEqual([0, 0]);
  });

  it("goes past the photograph's edge only as far as keeping the star on the stage needs", () => {
    const p = projectionWith();
    const star = nearEdge(p);
    const [[needed]] = p.middlesKeeping(star, along)!;
    expect(needed).toBeGreaterThan(rightmost(p));
    expect(rightmost(p, star)).toBeCloseTo(needed, 9);
    expect(
      onStageFrom(p, star, { along, x: rightmost(p, star), y: 1000 })[0],
    ).toBeCloseTo(240 - 48, 6);
  });

  it("still stops at the photograph's other edges", () => {
    const p = projectionWith();
    expect(p.within(along, -1e6, 1000, nearEdge(p))[0]).toBe(
      p.within(along, -1e6, 1000)[0],
    );
  });

  it("doesn't go past the edges for a star the edges already let it keep", () => {
    const p = projectionWith();
    expect(rightmost(p, p.place(1500, 1000, 2100))).toBe(rightmost(p));
  });

  it("stays as the photograph was taken at Earth", () => {
    const p = projectionWith();
    const [x, y] = p.within(0, 1e6, 1e6, nearEdge(p));
    expect(x).toBeCloseTo(width / 2, 9);
    expect(y).toBeCloseTo(height / 2, 9);
  });
});

describe("easing toward where the reader wants to be", () => {
  it("lets a view past the edges glide back inside rather than jump", () => {
    const along = travel.alongAt(2000);
    const p = projectionFor(photographed, canvas, travel);
    const edge = p.within(along, 1e6, 1000)[0];
    const before = { along, x: edge + 30, y: 1000 };
    const after = { along, x: edge + 20, y: 1000 };
    expect(p.easedWithin(before, after)).toEqual([edge + 20, 1000]);
  });

  it("doesn't let a view past the edges move further out", () => {
    const along = travel.alongAt(2000);
    const p = projectionFor(photographed, canvas, travel);
    const edge = p.within(along, 1e6, 1000)[0];
    const before = { along, x: edge + 30, y: 1000 };
    const after = { along, x: edge + 50, y: 1000 };
    expect(p.easedWithin(before, after)[0]).toBeCloseTo(edge + 30, 9);
  });

  it("keeps a view inside the edges while travel eases back toward Earth", () => {
    const [far, near] = [travel.alongAt(3500), travel.alongAt(1500)];
    const p = projectionFor(photographed, canvas, travel);
    const farEdge = p.within(far, 1e6, 1000)[0];
    const nearEdge = p.within(near, 1e6, 1000)[0];
    expect(nearEdge).toBeLessThan(farEdge);
    const before = { along: far, x: farEdge, y: 1000 };
    const after = { along: near, x: farEdge, y: 1000 };
    expect(p.easedWithin(before, after)[0]).toBe(nearEdge);
  });
});

describe("where the photograph's edges are on the stage", () => {
  it("fills the stage's width from Earth, leaving room above and below", () => {
    const { aim } = projection.camera(fromEarth);
    const edges = projection.photographOnStage(aim, 0);
    expect(edges.left).toBeCloseTo(-400, 6);
    expect(edges.right).toBeCloseTo(400, 6);
    expect(edges.top).toBeCloseTo(-800 / 3, 6);
    expect(edges.bottom).toBeCloseTo(800 / 3, 6);
  });

  it("reaches past the stage on every side as the reader comes closer", () => {
    const along = 0.5;
    const [x, y] = projection.within(along, width / 2, height / 2);
    const { aim } = projection.camera({ along, x, y });
    const edges = projection.photographOnStage(aim, along);
    expect(edges.left).toBeLessThan(-400);
    expect(edges.right).toBeGreaterThan(400);
    expect(edges.top).toBeLessThan(-300);
    expect(edges.bottom).toBeGreaterThan(300);
  });

  it("puts the photograph's corners where they appear on the stage", () => {
    const spot = { along: 0.7, x: 400, y: 1700 };
    const { eye, aim } = projection.camera(spot);
    const edges = projection.photographOnStage(aim, spot.along);
    const topLeft = projection.onStage(
      projection.onPlane(0, 0),
      eye,
      aim,
      spot.along,
    );
    const bottomRight = projection.onStage(
      projection.onPlane(width, height),
      eye,
      aim,
      spot.along,
    );
    expect(topLeft[0]).toBeCloseTo(edges.left, 6);
    expect(topLeft[1]).toBeCloseTo(edges.top, 6);
    expect(bottomRight[0]).toBeCloseTo(edges.right, 6);
    expect(bottomRight[1]).toBeCloseTo(edges.bottom, 6);
  });
});

describe("where a line that runs past the reader starts being marked", () => {
  it("starts a line that is ahead of the reader all the way at its start", () => {
    expect(shareAheadOfReader(NEAREST_MARK, 100)).toBe(0);
    expect(shareAheadOfReader(20, 100)).toBe(0);
  });

  it("starts a line that runs past the reader just ahead of them", () => {
    const share = shareAheadOfReader(-100, 100)!;
    expect(-100 + 200 * share).toBeCloseTo(NEAREST_MARK, 5);
  });

  it("never starts a line behind the reader through rounding", () => {
    // Without a little extra, the cut on this line rounds to just under NEAREST_MARK.
    const share = shareAheadOfReader(-100, 100)!;
    expect(-100 + 200 * share).toBeGreaterThanOrEqual(NEAREST_MARK);
  });

  it("leaves out a line that never comes far enough ahead", () => {
    expect(shareAheadOfReader(-100, NEAREST_MARK - 0.1)).toBe(undefined);
    expect(shareAheadOfReader(-100, NEAREST_MARK)).toBe(undefined);
  });
});

describe("fading from the photograph's own stars to the drawn ones", () => {
  // Most stars are further away than the Rosette.
  const typicalStar = 9000;
  // The stage's corners are 500 pixels from its middle, so the photograph has
  // grown a pixel there once the reader has come a 501st of the way to it.
  const grownByAPixel = travel.alongAt(nebula / 501);
  const grownByHalfAPixel = travel.alongAt(nebula / 1001);

  it("shows only the photograph's own stars at Earth", () => {
    expect(projection.starsDrawn(0, typicalStar)).toBe(0);
  });

  it("is partway there before the photograph has grown a pixel at the stage's corners", () => {
    const halfway = projection.starsDrawn(grownByHalfAPixel, typicalStar);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);
  });

  it("shows only the drawn stars once the photograph has grown a pixel at the stage's corners", () => {
    expect(projection.starsDrawn(grownByAPixel, typicalStar)).toBe(1);
  });

  it("finishes sooner on a larger stage, whose corners move further", () => {
    const larger = projectionFor(
      photographed,
      { clientWidth: 1600, clientHeight: 1200, width: 3200, height: 2400 },
      travel,
    );
    expect(larger.starsDrawn(grownByHalfAPixel, typicalStar)).toBeGreaterThan(
      projection.starsDrawn(grownByHalfAPixel, typicalStar),
    );
  });

  it("is paced by the stars when they're much nearer than the photograph, as for a galaxy", () => {
    const galaxy = 21_000_000;
    const galaxyTravel = travelFor(galaxy, 45_000);
    const galaxyProjection = projectionFor(
      { ...photographed, distance: galaxy },
      canvas,
      galaxyTravel,
    );
    // Stars 5,000 light-years away have moved a pixel at the stage's corners
    // once the reader has come a 501st of the way to them.
    const along = galaxyTravel.alongAt(5000 / 501);
    expect(galaxyProjection.starsDrawn(along, 5000)).toBe(1);
  });
});
