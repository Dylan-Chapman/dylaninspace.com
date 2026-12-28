/** Moves the view when the photograph is set at another distance, or opened on another trip's place. */
import type { ObjectInView } from "@/utils/other-objects";
import { smoothstep } from "../shared/eased";

// How long the move takes, in milliseconds, and how long when the reader also
// goes a long way past the stars. Chosen by eye.
const ARRIVE_MS = 1800;
const RUSH_MS = 2600;
const FAR = 1000;

/** What the view shows: the stars from the reader's eye, and the photograph flat behind them. */
export interface Shot {
  /** Where the reader is, in light-years from Earth. */
  eye: number[];
  /** Which way the middle of the view is from the reader, as distance across and down per unit of distance ahead. */
  toward: number[];
  /** The photograph's pixel in the middle of the stage, and how many of its pixels one pixel of the stage spans. */
  photo: { x: number; y: number; scale: number };
  /** How far the photograph with its stars has faded to the starless one with the drawn stars, from 0 to 1. */
  fade: number;
  /** The object the reader is headed to, with the rest of the photograph dimmed around it. */
  headed?: Headed;
}

interface Headed {
  outline: ObjectInView["outline"];
  /** How far the rest has dimmed, from 0 to 1. */
  dim: number;
}

const between = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/**
 * How far the middle of the view has moved, from 0 to 1, when the scale has
 * gone `share` of the way from `from` to `to` at an even rate. Moving at the
 * pace the scale changes keeps one point of the picture still throughout, so
 * the move looks like closing in on somewhere rather than sliding and zooming.
 */
export function panShare(from: number, to: number, share: number) {
  const zoom = Math.log(to / from);
  return Math.abs(zoom) < 1e-3
    ? share
    : Math.expm1(zoom * share) / Math.expm1(zoom);
}

/** Brightens the photograph around one object by halfway, then dims it around the other. */
export function headedBetween(
  from: Headed | undefined,
  to: Headed | undefined,
  share: number,
): Headed | undefined {
  if (from && from.outline === to?.outline)
    return { ...from, dim: between(from.dim, to.dim, share) };
  if (!from) return to && { ...to, dim: to.dim * share };
  if (!to) return { ...from, dim: from.dim * (1 - share) };
  return share < 0.5
    ? { ...from, dim: from.dim * (1 - 2 * share) }
    : { ...to, dim: to.dim * (2 * share - 1) };
}

/** The view `share` of the way from one shot to another, with the reader going straight across. */
export function shotBetween(from: Shot, to: Shot, share: number): Shot {
  const panned = panShare(from.photo.scale, to.photo.scale, share);
  return {
    eye: from.eye.map((at, axis) => between(at, to.eye[axis], share)),
    toward: from.toward.map((at, axis) => between(at, to.toward[axis], share)),
    photo: {
      x: between(from.photo.x, to.photo.x, panned),
      y: between(from.photo.y, to.photo.y, panned),
      scale: from.photo.scale * (to.photo.scale / from.photo.scale) ** share,
    },
    // Once drawn, the stars stay drawn until the view arrives, since until
    // then they may not line up with the photograph's own.
    fade: Math.max(from.fade, to.fade),
    headed: headedBetween(from.headed, to.headed, share),
  };
}

/**
 * Whether two shots show the photograph in the same place at the same size,
 * to within half a pixel of the stage or so, however far away it is.
 */
export function samePicture({ photo: a }: Shot, { photo: b }: Shot) {
  const apart = Math.hypot(a.x - b.x, a.y - b.y) / b.scale;
  return apart < 0.5 && Math.abs(a.scale / b.scale - 1) < 0.002;
}

/** The shot, moved on by as much as the view has gone on from `first` to `now`. */
const movedOn = (shot: Shot, first: Shot, now: Shot): Shot => ({
  ...shot,
  eye: shot.eye.map((at, axis) => at + now.eye[axis] - first.eye[axis]),
  toward: shot.toward.map(
    (at, axis) => at + now.toward[axis] - first.toward[axis],
  ),
  photo: {
    x: shot.photo.x + now.photo.x - first.photo.x,
    y: shot.photo.y + now.photo.y - first.photo.y,
    scale: (shot.photo.scale * now.photo.scale) / first.photo.scale,
  },
});

/**
 * A move from `from` to wherever the view would be by itself. The view keeps
 * traveling as the reader scrolls during it, so scrolling never waits for it.
 */
export function arrivalFrom(from: Shot) {
  let passed = 0;
  let left = 1;
  let first: Shot | undefined;
  return {
    /** How much of the move is left, from 1 to 0. */
    get left() {
      return left;
    },
    /** The view `elapsed` milliseconds after the last one, or nothing once it has arrived. */
    next(to: Shot, elapsed: number): Shot | undefined {
      first ??= to;
      passed += elapsed;
      const far = Math.abs(first.eye[2] - from.eye[2]) > FAR;
      const takes = far ? RUSH_MS : ARRIVE_MS;
      const share = smoothstep(0, takes, passed);
      left = 1 - share;
      if (passed >= takes) return undefined;
      return {
        ...movedOn(shotBetween(from, first, share), first, to),
        headed: headedBetween(from.headed, to.headed, share),
      };
    },
  };
}
