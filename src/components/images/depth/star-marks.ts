/**
 * Places the marks for a chosen star or object, the ring around the one a
 * click would choose, and the labels on the other objects.
 */
import { halfHeightOf, namePlacement } from "@/utils/object-labels";
import type { Stars } from "@/utils/stars";
import type { Choices } from "./choices";
import type { ObjectFinder } from "./find-object";
import { outlinePath, radiusToward } from "./outline";
import { roughly, uncertaintyOf } from "./star-description/distance";
import {
  NEAREST_MARK,
  shareAheadOfReader,
  type Projection,
} from "./projection";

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
    objects,
    objectNames,
    choices,
  }: {
    stars: Stars;
    projection: Projection;
    canvas: HTMLCanvasElement;
    noticeableReach: (star: number, eye: number[]) => number;
    objects: ObjectFinder;
    /** What the tag calls each object. */
    objectNames: string[];
    choices: Choices;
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
  const labelRings = marks.querySelectorAll("[data-object-rings]");
  const labels = [
    ...marks.querySelectorAll<HTMLElement>("[data-object-tag]"),
  ].map((label) => ({
    label,
    name: label.querySelector<HTMLElement>("[data-object-name]")!,
  }));
  let labeled = false;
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

  // An object's outline on the stage, in pixels from its top-left corner.
  const outlineOn = (object: number, aim: number[], along: number) => {
    const outline = objects.outlineOf(object, aim, along);
    return {
      ...outline,
      x: outline.x + canvas.clientWidth / 2,
      y: outline.y + canvas.clientHeight / 2,
    };
  };

  const hideDashes = () => {
    for (const path of [dashes, dashEdges, dashesBehind, dashEdgesBehind])
      path.setAttribute("d", "");
    clearAround(dashesClear, { x: 0, y: 0 }, 0);
    clearAround(dashEdgesClear, { x: 0, y: 0 }, 0);
  };

  // Draws the ring with a short line out from it to the tag, which goes up
  // and to the right of the ring if it can, but stays on the stage and keeps
  // clear of a line running out `toward` a direction. `ringOut` is how far
  // the ring is from `at` toward a direction, in radians clockwise from the
  // x axis.
  function ringAndTag(
    ring: string,
    at: Point,
    ringOut: (direction: number) => number,
    toward = [0, 0],
  ) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const [right, up] = [
      [1, -1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]
      .map(([right, up]) => {
        const out = ringOut(Math.atan2(up, right)) + LEADER;
        const x = at.x + right * (out + tag.offsetWidth);
        const y = at.y + up * (out + tag.offsetHeight);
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
      at.x + right * out * Math.SQRT1_2,
      at.y + up * out * Math.SQRT1_2,
    ];
    const fromRing = ringOut(Math.atan2(up, right));
    const [fromX, fromY] = corner(fromRing);
    const [toX, toY] = corner(fromRing + LEADER);
    const ringPath = ring + `M${fromX} ${fromY}L${toX} ${toY}`;
    rings.forEach((r) => r.setAttribute("d", ringPath));
    tag.hidden = false;
    tag.style.transform = `translate(${right > 0 ? toX : toX - tag.offsetWidth}px, ${up < 0 ? toY - tag.offsetHeight : toY}px)`;
  }

  // Labels every object whose middle is on the stage, except a chosen one,
  // which has its own tag. On the trip in from the ground, the photograph is
  // drawn small in the sky, so the objects aren't labeled.
  function drawLabels(aim: number[], along: number, chosenObject: number) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    let path = "";
    labels.forEach(({ label, name }, object) => {
      const outline = outlineOn(object, aim, along);
      const shown =
        labeled &&
        along >= 0 &&
        object !== chosenObject &&
        outline.x >= 0 &&
        outline.x <= w &&
        outline.y >= 0 &&
        outline.y <= h;
      label.hidden = !shown;
      if (!shown) return;
      path += outlinePath(outline);
      const halfHeight = halfHeightOf(outline.rx, outline.ry, outline.rotation);
      const place = namePlacement(
        { ...outline, halfHeight },
        { width: w },
        { across: name.offsetWidth, up: name.offsetHeight + LEADER },
      );
      label.style.transform = `translate(${place.x}px, ${place.y}px)`;
      label.toggleAttribute("data-below", place.below);
      label.dataset.align = place.align;
    });
    labelRings.forEach((ring) => ring.setAttribute("d", path));
  }

  return {
    /** Labels the other objects, or takes their labels away. */
    showLabels(on: boolean) {
      labeled = on;
    },

    /** Shows the marks for a star or an object, or with -1 hides them. */
    choose(choice: number) {
      marks.toggleAttribute("data-chosen", choice >= 0);
      if (choice < 0) return;
      const object = choices.objectOf(choice);
      if (object >= 0) {
        tag.textContent = objectNames[object];
        return;
      }
      const [likely, nearest, farthest] = [
        stars.distance[choice],
        stars.nearest[choice],
        stars.farthest[choice],
      ];
      tag.textContent = `${roughly(likely, uncertaintyOf({ nearest, farthest }))} ly`;
    },

    /** Moves the marks to where the stars and objects are on the stage. */
    show(
      { eye, aim, along }: { eye: number[]; aim: number[]; along: number },
      chosen: number,
      hovered: number,
    ) {
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      let hoverPath = "";
      const hoveredObject = choices.objectOf(hovered);
      if (hoveredObject >= 0 && hovered !== chosen) {
        hoverPath = outlinePath(outlineOn(hoveredObject, aim, along));
      } else if (hovered >= 0 && hovered !== chosen) {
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
      const chosenObject = choices.objectOf(chosen);
      drawLabels(aim, along, chosenObject);
      if (chosen < 0) return;
      if (chosenObject >= 0) {
        hideDashes();
        const outline = outlineOn(chosenObject, aim, along);
        ringAndTag(outlinePath(outline), outline, (direction) =>
          radiusToward(outline, direction),
        );
        return;
      }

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
        let from = pointAt(start);
        // A dash that runs past the reader starts just ahead of them.
        const ahead = shareAheadOfReader(from.ahead, to.ahead);
        if (ahead === undefined) return;
        if (ahead) from = pointAt(start + (end - start) * ahead);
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
      const far = onLine(chosen, farthest, eye, aim, along);
      const length = Math.hypot(far.x - star.x, far.y - star.y) || Infinity;
      ringAndTag(circle(star.x, star.y, ring), star, () => ring, [
        (far.x - star.x) / length,
        (far.y - star.y) / length,
      ]);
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
