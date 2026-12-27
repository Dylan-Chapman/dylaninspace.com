/**
 * Places the marks for a chosen star or object, the ring around the one a
 * click would choose, and the labels on the other objects and on the stars
 * a link shows.
 */
import type { Box } from "@/utils/boxes";
import { halfHeightOf, halfWidthOf } from "@/utils/object-labels";
import type { Stars } from "@/utils/stars";
import type { Choices } from "./choices";
import { choiceNamedAt } from "../shared/name-under";
import type { ObjectFinder } from "./find-object";
import {
  forgetPlace,
  placeObjectNames,
  type ShownName,
} from "../shared/place-object-names";
import { lineNearStar } from "./line-near-star";
import { canPointInside, outlinePath } from "../shared/outline";
import { starRingRadius } from "../shared/star-light";
import type { ChosenStar } from "../shared/star-description/chosen-star";
import {
  NEAREST_MARK,
  shareAheadOfReader,
  type Projection,
  type StageSize,
} from "./projection";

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
// How far past the dashes' start the line is kept clear of names: as far as
// the chosen star's own name reaches beside its ring, with its short line
// and a long name.
const NAME_REACH = 160;

type Point = { x: number; y: number };

/** Where the chosen star's or object's name goes beside it, and the marks that no name covers. */
interface ChosenMark {
  name: Omit<ShownName, "label">;
  keepClear?: Box[];
}

export function starMarks(
  marks: HTMLElement,
  {
    stars,
    projection,
    stage,
    noticeableReach,
    objects,
    objectNames,
    isPlace,
    isHidden,
    objectNameBelow,
    starNameBelow,
    choices,
  }: {
    stars: Stars;
    projection: Projection;
    stage: StageSize;
    noticeableReach: (star: number, eye: number[]) => number;
    objects: ObjectFinder;
    /** What the tag calls each object. */
    objectNames: string[];
    /** Whether an object is a place outlined by hand, which the labels leave out. */
    isPlace: (object: number) => boolean;
    /** Whether an object is a galaxy or quasar behind that's hidden, which only the dev server shows. */
    isHidden: (object: number) => boolean;
    /** Whether an object's or a star's name tries below its ring before above it. */
    objectNameBelow: (object: number) => boolean;
    starNameBelow: (star: number) => boolean;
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
  const rings = marks.querySelectorAll("[data-chosen-ring]");
  const hoverRings = marks.querySelectorAll("[data-hover-ring]");
  const tag = marks.querySelector<HTMLElement>("[data-chosen-tag]")!;
  const tagText = tag.querySelector<HTMLElement>("[data-object-name]")!;
  let tagged = -1;
  const labelRings = marks.querySelectorAll("[data-object-rings]");
  const hiddenRings = marks.querySelectorAll("[data-hidden-rings]");
  const labels = [...marks.querySelectorAll<HTMLElement>("[data-object-tag]")];
  const starTag = marks.querySelector<HTMLTemplateElement>(
    "[data-group-star-tag]",
  )!;
  let labeled = false;
  // The objects and stars a link from the text shows together, the stars
  // with their tags.
  let groupObjects: number[] = [];
  let groupStars = new Map<number, HTMLElement>();
  // Both stars of a pair worth finding, or whatever the list points at.
  let highlighted: number[] = [];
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
      x: x + stage.clientWidth / 2,
      y: y + stage.clientHeight / 2,
      ahead,
    };
  }

  const ringAround = (star: number, eye: number[]) =>
    starRingRadius(noticeableReach(star, eye));

  // An object's outline on the stage, in pixels from its top-left corner.
  const outlineOn = (object: number, aim: number[], along: number) => {
    const outline = objects.outlineOf(object, aim, along);
    return {
      ...outline,
      x: outline.x + stage.clientWidth / 2,
      y: outline.y + stage.clientHeight / 2,
    };
  };

  const hideDashes = () => {
    for (const path of [dashes, dashEdges, dashesBehind, dashEdgesBehind])
      path.setAttribute("d", "");
    clearAround(dashesClear, { x: 0, y: 0 }, 0);
    clearAround(dashEdgesClear, { x: 0, y: 0 }, 0);
  };

  // The chosen object's ring, which its tag goes beside.
  function markObject(
    object: number,
    aim: number[],
    along: number,
  ): ChosenMark {
    hideDashes();
    const outline = outlineOn(object, aim, along);
    rings.forEach((ring) => ring.setAttribute("d", outlinePath(outline)));
    return {
      name: {
        x: outline.x,
        y: outline.y,
        halfWidth: halfWidthOf(outline.rx, outline.ry, outline.rotation),
        halfHeight: halfHeightOf(outline.rx, outline.ry, outline.rotation),
        belowFirst: objectNameBelow(object),
      },
    };
  }

  // Rings and tags the stars a link shows, other than the chosen one.
  function groupStarMarks(
    chosen: number,
    hovered: number[],
    eye: number[],
    aim: number[],
    along: number,
  ) {
    let path = "";
    const names: ShownName[] = [];
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    for (const [star, label] of groupStars) {
      const { x, y, ahead } = onLine(
        star,
        stars.distance[star],
        eye,
        aim,
        along,
      );
      const shown =
        along >= 0 &&
        star !== chosen &&
        ahead >= NEAREST_MARK &&
        x >= 0 &&
        x <= w &&
        y >= 0 &&
        y <= h;
      label.hidden = !shown;
      label.toggleAttribute("data-hovered", hovered.includes(star));
      if (!shown) continue;
      const ring = ringAround(star, eye);
      path += circle(x, y, ring);
      names.push({
        label,
        x,
        y,
        halfWidth: ring,
        halfHeight: ring,
        belowFirst: starNameBelow(star),
      });
    }
    return { path, names };
  }

  // Names the chosen star or object first, so its tag gets the best place,
  // then the other objects whose middle is on the stage, largest first, then
  // the stars a link shows. On the trip in from the ground, the photograph is
  // drawn small in the sky, so nothing else is labeled. A galaxy or quasar
  // behind gets its ring, but its name only while it's pointed at, or while
  // its ring is too large to point at.
  function drawNames(
    aim: number[],
    along: number,
    chosenMark: ChosenMark | undefined,
    chosenObject: number,
    hoveredObjects: number[],
    starMarks: { path: string; names: ShownName[] },
  ) {
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    tag.hidden = !chosenMark;
    let path = "";
    let hiddenPath = "";
    const others: (ShownName & { size: number })[] = [];
    labels.forEach((label, object) => {
      const outline = outlineOn(object, aim, along);
      const shown =
        ((labeled && !isPlace(object)) || groupObjects.includes(object)) &&
        along >= 0 &&
        object !== chosenObject &&
        outline.x >= 0 &&
        outline.x <= w &&
        outline.y >= 0 &&
        outline.y <= h;
      const large = !canPointInside(outline, stage);
      const named =
        hoveredObjects.includes(object) ||
        !label.hasAttribute("data-behind") ||
        large;
      label.hidden = !shown || !named;
      label.toggleAttribute("data-hovered", hoveredObjects.includes(object));
      label.toggleAttribute("data-large", large);
      if (!shown) return;
      if (isHidden(object)) hiddenPath += outlinePath(outline);
      else path += outlinePath(outline);
      if (!named) return;
      others.push({
        label,
        x: outline.x,
        y: outline.y,
        halfWidth: halfWidthOf(outline.rx, outline.ry, outline.rotation),
        halfHeight: halfHeightOf(outline.rx, outline.ry, outline.rotation),
        size: outline.rx * outline.ry,
        belowFirst: objectNameBelow(object),
      });
    });
    labelRings.forEach((ring) => ring.setAttribute("d", path + starMarks.path));
    hiddenRings.forEach((ring) => ring.setAttribute("d", hiddenPath));
    const shown: ShownName[] = [
      ...(chosenMark ? [{ ...chosenMark.name, label: tag }] : []),
      ...others.toSorted((a, b) => b.size - a.size),
      ...starMarks.names,
    ];
    placeObjectNames(
      shown,
      { width: w, height: h },
      chosenMark?.keepClear,
    ).forEach(({ x, y }, i) => {
      shown[i].label.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  // The chosen star's ring, and the dashes along the line it could be on,
  // from its nearest likely distance to its farthest. Its tag goes beside
  // the ring, clear of the line near it, unless the star is behind the reader.
  function markStar(
    chosen: number,
    eye: number[],
    aim: number[],
    along: number,
    range: ChosenStar | undefined,
  ): ChosenMark | undefined {
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    const star = onLine(chosen, stars.distance[chosen], eye, aim, along);
    const seen = star.ahead >= NEAREST_MARK;
    const ring = seen ? ringAround(chosen, eye) : 0;

    const name = {
      x: star.x,
      y: star.y,
      halfWidth: ring,
      halfHeight: ring,
      belowFirst: starNameBelow(chosen),
    };
    const path = seen ? circle(star.x, star.y, ring) : "";
    rings.forEach((r) => r.setAttribute("d", path));
    if (!range) {
      hideDashes();
      return seen ? { name } : undefined;
    }

    // Each dash covers the same number of light-years, so perspective makes
    // more distant dashes shorter, like a road's markings. Dashes also narrow
    // toward the far end, which shows which way the line runs even from far
    // away, where perspective barely changes their width.
    const { nearest, farthest } = range;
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
    const addDash = (start: number, end: number, side: "front" | "behind") => {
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

    if (!seen) return undefined;
    const line = Array.from({ length: DASHES + 1 }, (_, i) =>
      pointAt(i / DASHES),
    );
    return {
      name,
      keepClear: lineNearStar(line, star, {
        from: clear,
        to: clear + NAME_REACH,
        half: WIDEST_DASH / 2 + DASH_EDGE,
      }),
    };
  }

  return {
    /**
     * The star or object whose name shows at a point of the stage, in pixels
     * from its top left corner, or -1.
     */
    namedAt({ x, y }: Point) {
      const box = marks.getBoundingClientRect();
      const scale = box.width / marks.clientWidth || 1;
      return choiceNamedAt(
        [
          [tagged, tag],
          ...labels.map((label, object) => [object, label] as const),
          ...[...groupStars].map(
            ([star, label]) => [choices.ofStar(star), label] as const,
          ),
        ],
        box.left + x * scale,
        box.top + y * scale,
      );
    },

    /** Labels the other objects, or takes their labels away. */
    showLabels(on: boolean) {
      labeled = on;
    },

    /**
     * Rings and labels the objects and stars a link from the text shows
     * together.
     */
    showGroup(objects: number[], shown: number[]) {
      groupObjects = objects;
      for (const label of groupStars.values()) label.remove();
      groupStars = new Map(
        shown.map((star) => {
          const copy = starTag.content.firstElementChild!.cloneNode(true);
          const label = copy as HTMLElement;
          label.querySelector("[data-object-name]")!.textContent = "…";
          starTag.before(label);
          return [star, label];
        }),
      );
    },

    /** Highlights stars and objects as if they were pointed at. */
    highlight(choices: number[]) {
      highlighted = choices;
    },

    /** Tags a star with its name, where it's chosen or a link shows it. */
    nameStar(star: number, name: string) {
      if (choices.ofStar(star) === tagged) tagText.textContent = name;
      const label = groupStars.get(star)?.querySelector("[data-object-name]");
      if (label) label.textContent = name;
    },

    /** Shows the marks for a star or an object, or with -1 hides them. */
    choose(choice: number) {
      marks.toggleAttribute("data-chosen", choice >= 0);
      // The tag now names something else, so it starts from its best place.
      if (choice !== tagged) forgetPlace(tag);
      tagged = choice;
      if (choice < 0) return;
      const object = choices.objectOf(choice);
      tagText.textContent = object >= 0 ? objectNames[object] : "…";
    },

    /** Moves the marks to where the stars and objects are on the stage. */
    show(
      { eye, aim, along }: { eye: number[]; aim: number[]; along: number },
      chosen: number,
      hovered: number,
      range: ChosenStar | undefined,
    ) {
      let hoverPath = "";
      const lit = [...new Set([hovered, ...highlighted])];
      const litObjects = lit.map(choices.objectOf).filter((it) => it >= 0);
      const litStars = lit.map(choices.starOf).filter((it) => it >= 0);
      for (const object of litObjects)
        if (object !== choices.objectOf(chosen))
          hoverPath += outlinePath(outlineOn(object, aim, along));
      for (const star of litStars) {
        if (star === choices.starOf(chosen)) continue;
        const { x, y, ahead } = onLine(
          star,
          stars.distance[star],
          eye,
          aim,
          along,
        );
        if (ahead >= NEAREST_MARK)
          hoverPath += circle(x, y, ringAround(star, eye));
      }
      hoverRings.forEach((ring) => ring.setAttribute("d", hoverPath));
      const chosenObject = choices.objectOf(chosen);
      const chosenStar = choices.starOf(chosen);
      const chosenMark =
        chosen < 0
          ? undefined
          : chosenObject >= 0
            ? markObject(chosenObject, aim, along)
            : markStar(chosenStar, eye, aim, along, range);
      drawNames(
        aim,
        along,
        chosenMark,
        chosenObject,
        litObjects,
        groupStarMarks(chosenStar, litStars, eye, aim, along),
      );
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
