/** Places the marks for a chosen star, and the ring around the star a click would choose. */
import type { Stars } from "@/utils/stars";
import { roughly, uncertaintyOf } from "./star-description/distance";
import { NEAREST_MARK, type Projection } from "./projection";

// The ring goes around a star's noticeable light, the part a click chooses
// it by, rather than its faint edge, which can't be seen against the nebula.
// Sizes are in pixels of the screen.
const RING = 6;
const RING_GAP = 3;
const LEADER = 12;
// DASH_SHARE is how much of each dash's share of the line it covers, the rest
// being the gap. Widths are in pixels at the star's distance.
const DASHES = 16;
const DASH_SHARE = 0.55;
const DASH_WIDTH = 2.1;
const NARROWEST_DASH = 1.1;
const WIDEST_DASH = 6.4;
const DASH_EDGE = 1.75;
// How far outside the ring the dashes start, chosen by eye to leave a little
// of the photograph between the ring's dark edge and the dashes'.
const DASH_CLEARANCE = 7;

type Point = { x: number; y: number };

export function starMarks(
  marks: HTMLElement,
  {
    stars,
    projection,
    canvas,
    noticeableReach,
  }: {
    stars: Stars;
    projection: Projection;
    canvas: HTMLCanvasElement;
    noticeableReach: (star: number, eye: number[]) => number;
  },
) {
  const part = (name: string) =>
    marks.querySelector<HTMLElement>(`[data-star-${name}]`)!;
  const dashes = part("dashes");
  const dashEdges = part("dash-edges");
  const dashesBehind = part("dashes-behind");
  const dashEdgesBehind = part("dash-edges-behind");
  const dashesClear = part("dashes-clear");
  const dashEdgesClear = part("dash-edges-clear");
  const rings = marks.querySelectorAll("[data-star-ring]");
  const hoverRings = marks.querySelectorAll("[data-star-hover]");
  const tag = part("tag");
  const { nebula } = projection;

  // Where a point on the line from Earth through a star is on the stage, in
  // pixels from its top-left corner, and how far ahead of the reader it is.
  function onLine(
    star: number,
    lightYears: number,
    eye: number[],
    aim: number[],
    along: number,
  ) {
    const point = projection.place(stars.x[star], stars.y[star], lightYears);
    const ahead = point[2] - eye[2];
    if (ahead < NEAREST_MARK) return { x: NaN, y: NaN, ahead };
    const [x, y] = projection.onStage(point, eye, aim, along);
    return {
      x: x + canvas.clientWidth / 2,
      y: y + canvas.clientHeight / 2,
      ahead,
    };
  }

  const ringAround = (star: number, eye: number[]) =>
    Math.max(RING, noticeableReach(star, eye) + RING_GAP);

  return {
    /** Shows the marks for a star, or with -1 hides them. */
    choose(star: number) {
      marks.toggleAttribute("data-chosen", star >= 0);
      if (star < 0) return;
      const [likely, nearest, farthest] = [
        stars.distance[star],
        stars.nearest[star],
        stars.farthest[star],
      ];
      tag.textContent = `${roughly(likely, uncertaintyOf({ nearest, farthest }))} ly`;
    },

    /** Moves the marks to where the stars are on the stage. */
    show(
      { eye, aim, along }: { eye: number[]; aim: number[]; along: number },
      chosen: number,
      hovered: number,
    ) {
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      let hoverPath = "";
      if (hovered >= 0 && hovered !== chosen) {
        const { x, y, ahead } = onLine(
          hovered,
          stars.distance[hovered],
          eye,
          aim,
          along,
        );
        if (ahead >= NEAREST_MARK)
          hoverPath = circle(x, y, ringAround(hovered, eye));
      }
      hoverRings.forEach((ring) => ring.setAttribute("d", hoverPath));
      if (chosen < 0) return;

      const star = onLine(chosen, stars.distance[chosen], eye, aim, along);
      const seen = star.ahead >= NEAREST_MARK;
      const ring = seen ? ringAround(chosen, eye) : 0;

      // Each dash covers the same number of light-years, so perspective makes
      // further dashes shorter, like a road's markings. Dashes also narrow
      // toward the far end, which shows which way the line runs even from far
      // away, where perspective barely changes their width.
      const [nearest, farthest] = [
        stars.nearest[chosen],
        stars.farthest[chosen],
      ];
      const pointAt = (share: number) => {
        const point = onLine(
          chosen,
          nearest + (farthest - nearest) * share,
          eye,
          aim,
          along,
        );
        const width =
          DASH_WIDTH *
          (1.4 - 0.8 * share) *
          (seen ? star.ahead / point.ahead : 1);
        const half = Math.min(WIDEST_DASH, Math.max(NARROWEST_DASH, width)) / 2;
        return { ...point, half };
      };
      // Close up, one dash can cross the whole stage, so it's judged by the
      // whole dash, not by its ends.
      const offStage = (from: Point, to: Point, margin: number) =>
        Math.max(from.x, to.x) < -margin ||
        Math.min(from.x, to.x) > w + margin ||
        Math.max(from.y, to.y) < -margin ||
        Math.min(from.y, to.y) > h + margin;
      // The part of the line behind the photograph is drawn fainter, so a dash
      // that crosses the photograph is split where it does.
      const paths = { front: ["", ""], behind: ["", ""] };
      const addDash = (
        start: number,
        end: number,
        side: "front" | "behind",
      ) => {
        if (end <= start) return;
        const to = pointAt(end);
        if (to.ahead < NEAREST_MARK) return;
        let from = pointAt(start);
        // A dash that runs past the reader starts just ahead of them. How far
        // ahead a point is changes evenly along the line, so the cut is exact;
        // it's a millionth of a light-year further, so rounding can't put it
        // behind the reader.
        if (from.ahead < NEAREST_MARK) {
          const cut =
            (NEAREST_MARK + 1e-6 - from.ahead) / (to.ahead - from.ahead);
          if (cut >= 1) return;
          from = pointAt(start + (end - start) * cut);
        }
        const margin = Math.max(from.half, to.half) + DASH_EDGE;
        if (offStage(from, to, margin)) return;
        paths[side][0] += dash(from, to, from.half, to.half, 0);
        paths[side][1] += dash(
          from,
          to,
          from.half + DASH_EDGE,
          to.half + DASH_EDGE,
          DASH_EDGE,
        );
      };
      const through = (nebula - nearest) / (farthest - nearest || 1);
      for (let i = 0; i < DASHES; i++) {
        const [start, end] = [i / DASHES, (i + DASH_SHARE) / DASHES];
        addDash(start, Math.min(end, through), "front");
        addDash(Math.max(start, through), end, "behind");
      }
      dashes.setAttribute("d", paths.front[0]);
      dashEdges.setAttribute("d", paths.front[1]);
      dashesBehind.setAttribute("d", paths.behind[0]);
      dashEdgesBehind.setAttribute("d", paths.behind[1]);
      const clear = seen ? ring + DASH_CLEARANCE : 0;
      clearAround(dashesClear, star, clear);
      clearAround(dashEdgesClear, star, Math.max(0, clear - DASH_EDGE));

      tag.hidden = !seen;
      if (!seen) {
        rings.forEach((r) => r.setAttribute("d", ""));
        return;
      }
      // The tag goes up and to the right of the ring if it can, but stays on
      // the stage and keeps clear of the dashed line.
      const far = onLine(chosen, farthest, eye, aim, along);
      const length = Math.hypot(far.x - star.x, far.y - star.y) || Infinity;
      const toward = [(far.x - star.x) / length, (far.y - star.y) / length];
      const out = ring + LEADER;
      const [right, up] = [
        [1, -1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]
        .map(([right, up]) => {
          const x = star.x + right * (out + tag.offsetWidth);
          const y = star.y + up * (out + tag.offsetHeight);
          const fits = x > 0 && x < w && y > 0 && y < h;
          const alongLine = Math.abs(
            (right * toward[0] + up * toward[1]) * Math.SQRT1_2,
          );
          return { side: [right, up], worse: (fits ? 0 : 2) + alongLine };
        })
        .reduce((best, next) =>
          next.worse < best.worse - 0.1 ? next : best,
        ).side;
      const corner = (out: number) => [
        star.x + right * out * Math.SQRT1_2,
        star.y + up * out * Math.SQRT1_2,
      ];
      const [fromX, fromY] = corner(ring);
      const [toX, toY] = corner(ring + LEADER);
      const ringPath =
        circle(star.x, star.y, ring) + `M${fromX} ${fromY}L${toX} ${toY}`;
      rings.forEach((r) => r.setAttribute("d", ringPath));
      tag.style.transform = `translate(${right > 0 ? toX : toX - tag.offsetWidth}px, ${up < 0 ? toY - tag.offsetHeight : toY}px)`;
    },
  };
}

/**
 * A dash from `from` to `to` as an SVG path, `fromHalf` and `toHalf` pixels
 * either side of the line at each end, and longer by `extend` pixels at both.
 */
function dash(
  from: Point,
  to: Point,
  fromHalf: number,
  toHalf: number,
  extend: number,
) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const [ax, ay] = [from.x - dx * extend, from.y - dy * extend];
  const [bx, by] = [to.x + dx * extend, to.y + dy * extend];
  const [nx, ny] = [-dy, dx];
  return (
    `M${ax + nx * fromHalf} ${ay + ny * fromHalf}` +
    `L${bx + nx * toHalf} ${by + ny * toHalf}` +
    `L${bx - nx * toHalf} ${by - ny * toHalf}` +
    `L${ax - nx * fromHalf} ${ay - ny * fromHalf}Z`
  );
}

/** Moves a mask's circle to `r` pixels around a point, or with 0 hides nothing. */
function clearAround(circle: Element, { x, y }: Point, r: number) {
  circle.setAttribute("r", String(r));
  if (r) {
    circle.setAttribute("cx", String(x));
    circle.setAttribute("cy", String(y));
  }
}

/** A circle as an SVG path. */
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
