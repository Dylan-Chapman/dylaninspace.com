/** Finds stars by where they are, since WebGL can't say what it drew where. */
import { skyToPixel, type PlateSolve, type Stars } from "@/utils/stars";
import {
  NEAREST_MARK,
  type Edges,
  type Projection,
  type Spot,
  type StageSize,
} from "./projection";
import type { SkyPoint } from "../group";
import { FLOATS_PER_STAR, reachOf } from "./star-light";

// Only stars drawn at least this bright (0 to 1) can be chosen, and the edge
// of a star's light is where it becomes fainter. With fainter stars, a field
// as crowded as the Milky Way would leave no empty sky to drag from.
export const NOTICEABLE = 0.1;

export type StarFinder = ReturnType<typeof starFinder>;

export function starFinder({
  stars,
  vertices,
  solve,
  projection,
  canvas,
  screenPixel,
  shown,
}: {
  stars: Stars;
  vertices: Float32Array;
  solve: PlateSolve;
  projection: Projection;
  canvas: StageSize;
  /** How many pixels of the canvas one pixel of the page spans, which zooming the page changes. */
  screenPixel: () => number;
  /** Where the view shows the reader now. */
  shown: Spot;
}) {
  const {
    camera,
    onStage,
    photoPixelsPerPixel,
    photographOnStage,
    pixel,
    nebula,
  } = projection;
  // Stars past the photograph's edges aren't drawn, so they can't be chosen.
  const onPhotograph = (
    [x, y]: number[],
    { left, top, right, bottom }: Edges,
  ) => x >= left && x <= right && y >= top && y <= bottom;

  const noticeableReach = (star: number, eye: number[]) =>
    reachOf(
      vertices,
      star,
      eye,
      projection.canvasPixelsPerPhotoPixel(),
      screenPixel(),
      NOTICEABLE,
    );

  /** Whether a star is noticeable on the photograph where it shows on the stage. */
  function shownOnStage(star: number) {
    const { eye, aim } = camera(shown);
    const at = vertices.subarray(
      star * FLOATS_PER_STAR,
      star * FLOATS_PER_STAR + 3,
    );
    if (at[2] - eye[2] < NEAREST_MARK) return false;
    const [x, y] = onStage(at, eye, aim, shown.along);
    return (
      Math.abs(x) < canvas.clientWidth / 2 &&
      Math.abs(y) < canvas.clientHeight / 2 &&
      onPhotograph([x, y], photographOnStage(aim, shown.along)) &&
      noticeableReach(star, eye) > 0
    );
  }

  return {
    noticeableReach,

    /**
     * The star drawn at a point of the stage, in pixels from its middle, or
     * -1 if none is within `reach` pixels of it. Stars are compared by how
     * far the point is from the edge of their light, so a click on a bright
     * star chooses it even when a star too faint to notice is drawn nearer
     * the point.
     */
    at(point: number[], reach: number) {
      const { eye, aim } = camera(shown);
      const photograph = photographOnStage(aim, shown.along);
      let found = -1;
      let best = reach;
      // The same sums as onStage, written out, because this runs for every
      // star each time the mouse moves.
      const scale = photoPixelsPerPixel(shown.along) * pixel * nebula;
      for (let star = 0; star < stars.count; star++) {
        const at = star * FLOATS_PER_STAR;
        const ahead = vertices[at + 2] - eye[2];
        if (ahead < NEAREST_MARK) continue;
        const out = (nebula - eye[2]) / ahead;
        const x = (eye[0] + (vertices[at] - eye[0]) * out - aim[0]) / scale;
        const y = (eye[1] + (vertices[at + 1] - eye[1]) * out - aim[1]) / scale;
        const off = Math.hypot(x - point[0], y - point[1]);
        if (off > reach + 50 || !onPhotograph([x, y], photograph)) continue;
        const light = noticeableReach(star, eye);
        if (light && off - light < best) [found, best] = [star, off - light];
      }
      return found;
    },

    /**
     * The next noticeable star on the stage after `from` that's fainter, or
     * with `step` -1 brighter, since the stars are stored brightest first.
     * With no star to start `from`, it starts from the brightest or the
     * faintest. Past the last one it's -1, so the next step starts again.
     */
    next(from: number, step: 1 | -1) {
      const first = from >= 0 ? from + step : step > 0 ? 0 : stars.count - 1;
      for (let star = first; star >= 0 && star < stars.count; star += step)
        if (shownOnStage(star)) return star;
      return -1;
    },

    onStage: shownOnStage,

    /** The star at a point of the sky, or -1 if none is within a pixel of the photograph of it. */
    on: (point: SkyPoint) => starOnSky(stars, solve, point),
  };
}

/** The star at a point of the sky, or -1 if none is within a pixel of the photograph of it. */
export function starOnSky(
  stars: Pick<Stars, "count" | "x" | "y">,
  solve: PlateSolve,
  { ra, dec }: SkyPoint,
) {
  const [x, y] = skyToPixel(solve, ra, dec);
  let found = -1;
  let best = 1;
  for (let star = 0; star < stars.count; star++) {
    const off = Math.hypot(stars.x[star] - x, stars.y[star] - y);
    if (off < best) [found, best] = [star, off];
  }
  return found;
}
