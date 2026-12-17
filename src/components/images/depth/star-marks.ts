/**
 * Places the marks for a chosen star or object, the ring around the one a
 * click would choose, and the labels on the other objects and on the stars
 * a link shows.
 */
import type { Box } from "@/utils/boxes";
import {
  halfHeightOf,
  halfWidthOf,
  type NamePlace,
} from "@/utils/object-labels";
import type { Stars } from "@/utils/stars";
import type { Choices } from "./choices";
import type { ObjectFinder } from "./find-object";
import { placeObjectNames, type ShownName } from "../place-object-names";
import { lineNearStar } from "./line-near-star";
import { moved, namesRest } from "./names-rest";
import { outlinePath } from "./outline";
import { starRingRadius } from "./star-light";
import { distanceTag } from "./star-description/distance";
import {
  NEAREST_MARK,
  shareAheadOfReader,
  type Projection,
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
// How long names hold their places, over the chosen star's line if need be,
// after the view last moved, before they move to their best places. As the
// reader moves past a star's line, the line can swing right around its ring
// in a quarter of a second, so names keeping clear of it while the view moves
// would jump from place to place.
const NAMES_REST_MS = 250;
// How far a ring, or the part of the star's line that names keep clear of,
// has to move between frames, in pixels, for the view to count as moving, so
// the last slow pixels of a glide count as still.
const MOVING_PX = 0.5;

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
    canvas,
    noticeableReach,
    objects,
    objectNames,
    isHidden,
    objectNameBelow,
    starNameBelow,
    choices,
  }: {
    stars: Stars;
    projection: Projection;
    canvas: HTMLCanvasElement;
    noticeableReach: (star: number, eye: number[]) => number;
    objects: ObjectFinder;
    /** What the tag calls each object. */
    objectNames: string[];
    /** Whether an object is a galaxy behind that's hidden, which only the dev server shows. */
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
  const { nebula } = projection;
  // Where the names went last time, which they keep while the view moves.
  const lastPlaces = new WeakMap<
    HTMLElement,
    Pick<NamePlace, "side" | "align">
  >();
  let lastSpots = new Map<unknown, Point>();
  const holdNamesFor = namesRest(NAMES_REST_MS);
  let namesMove = 0;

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
    starRingRadius(noticeableReach(star, eye));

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
    eye: number[],
    aim: number[],
    along: number,
  ) {
    let path = "";
    const names: ShownName[] = [];
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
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
  // drawn small in the sky, so nothing else is labeled. A galaxy behind gets
  // its ring, but its name only while it's pointed at.
  function drawNames(
    aim: number[],
    along: number,
    chosenMark: ChosenMark | undefined,
    chosenObject: number,
    hoveredObject: number,
    starMarks: { path: string; names: ShownName[] },
  ) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    tag.hidden = !chosenMark;
    let path = "";
    let hiddenPath = "";
    const others: (ShownName & { size: number })[] = [];
    labels.forEach((label, object) => {
      const outline = outlineOn(object, aim, along);
      const shown =
        (labeled || groupObjects.includes(object)) &&
        along >= 0 &&
        object !== chosenObject &&
        outline.x >= 0 &&
        outline.x <= w &&
        outline.y >= 0 &&
        outline.y <= h;
      const named =
        object === hoveredObject || !label.hasAttribute("data-behind");
      label.hidden = !shown || !named;
      label.toggleAttribute("data-hovered", object === hoveredObject);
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
    const placeAll = (hold: boolean) =>
      placeObjectNames(
        shown.map((name) => ({
          ...name,
          was: hold ? lastPlaces.get(name.label) : undefined,
        })),
        { width: w, height: h },
        hold ? [] : chosenMark?.keepClear,
      ).forEach((spot, i) => {
        const { label } = shown[i];
        label.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        if ("side" in spot) lastPlaces.set(label, spot);
        else lastPlaces.delete(label);
      });
    const spots = new Map<unknown, Point>(
      shown.map(({ label, x, y }) => [label, { x, y }]),
    );
    chosenMark?.keepClear?.forEach(({ left, right, top, bottom }, i) =>
      spots.set(i, { x: (left + right) / 2, y: (top + bottom) / 2 }),
    );
    const hold = holdNamesFor(
      moved(lastSpots, spots, MOVING_PX),
      performance.now(),
    );
    lastSpots = spots;
    clearTimeout(namesMove);
    placeAll(hold > 0);
    if (hold) namesMove = window.setTimeout(placeAll, hold, false);
  }

  // The chosen star's ring, and the dashes along the line it could be on,
  // from its nearest likely distance to its farthest. Its tag goes beside
  // the ring, clear of the line near it, unless the star is behind the reader.
  function markStar(
    chosen: number,
    eye: number[],
    aim: number[],
    along: number,
  ): ChosenMark | undefined {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const star = onLine(chosen, stars.distance[chosen], eye, aim, along);
    const seen = star.ahead >= NEAREST_MARK;
    const ring = seen ? ringAround(chosen, eye) : 0;

    // Each dash covers the same number of light-years, so perspective makes
    // further dashes shorter, like a road's markings. Dashes also narrow
    // toward the far end, which shows which way the line runs even from far
    // away, where perspective barely changes their width.
    const [nearest, farthest] = [stars.nearest[chosen], stars.farthest[chosen]];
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

    if (!seen) {
      rings.forEach((r) => r.setAttribute("d", ""));
      return undefined;
    }
    rings.forEach((r) => r.setAttribute("d", circle(star.x, star.y, ring)));
    const line = Array.from({ length: DASHES + 1 }, (_, i) =>
      pointAt(i / DASHES),
    );
    return {
      name: {
        x: star.x,
        y: star.y,
        halfWidth: ring,
        halfHeight: ring,
        belowFirst: starNameBelow(chosen),
      },
      keepClear: lineNearStar(line, star, {
        from: clear,
        to: clear + NAME_REACH,
        half: WIDEST_DASH / 2 + DASH_EDGE,
      }),
    };
  }

  return {
    /** Labels the other objects, or takes their labels away. */
    showLabels(on: boolean) {
      labeled = on;
    },

    /**
     * Rings and labels the objects and stars a link from the text shows
     * together. A star is tagged with its distance until it's named.
     */
    showGroup(objects: number[], shown: number[]) {
      groupObjects = objects;
      for (const label of groupStars.values()) label.remove();
      groupStars = new Map(
        shown.map((star) => {
          const copy = starTag.content.firstElementChild!.cloneNode(true);
          const label = copy as HTMLElement;
          label.querySelector("[data-object-name]")!.textContent = distanceTag({
            likely: stars.distance[star],
            nearest: stars.nearest[star],
            farthest: stars.farthest[star],
          });
          starTag.before(label);
          return [star, label];
        }),
      );
    },

    /** Tags a star with its name, where it's chosen or a link shows it. */
    nameStar(star: number, name: string) {
      // Choices number the stars first, so a star's number is also its choice's.
      if (star === tagged) tagText.textContent = name;
      const label = groupStars.get(star)?.querySelector("[data-object-name]");
      if (label) label.textContent = name;
    },

    /** Shows the marks for a star or an object, or with -1 hides them. */
    choose(choice: number) {
      marks.toggleAttribute("data-chosen", choice >= 0);
      // Forget where everything was, since the tag and the line now mark
      // something else, and their jump there isn't the view moving.
      if (choice !== tagged) {
        lastPlaces.delete(tag);
        lastSpots.clear();
      }
      tagged = choice;
      if (choice < 0) return;
      const object = choices.objectOf(choice);
      if (object >= 0) {
        tagText.textContent = objectNames[object];
        return;
      }
      tagText.textContent = distanceTag({
        likely: stars.distance[choice],
        nearest: stars.nearest[choice],
        farthest: stars.farthest[choice],
      });
    },

    /** Moves the marks to where the stars and objects are on the stage. */
    show(
      { eye, aim, along }: { eye: number[]; aim: number[]; along: number },
      chosen: number,
      hovered: number,
    ) {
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
      const chosenMark =
        chosen < 0
          ? undefined
          : chosenObject >= 0
            ? markObject(chosenObject, aim, along)
            : markStar(chosen, eye, aim, along);
      drawNames(
        aim,
        along,
        chosenMark,
        chosenObject,
        hoveredObject,
        groupStarMarks(chosen, eye, aim, along),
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
