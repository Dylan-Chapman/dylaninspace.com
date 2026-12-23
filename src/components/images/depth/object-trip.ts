/** The objects the 3D view can set the photograph's distance by, since a flat photograph can only be at one of theirs at a time. */
import { markName } from "@/utils/depth-scale";
import { labelName, type ObjectInView } from "@/utils/other-objects";
import { inRadians, isInside } from "../shared/outline";
import type { Scene } from "./depth-view";

/** An object, or several close together, whose distance the photograph can be set at. */
export interface Destination {
  /** What the entry lists it as, or nothing for the photographed object. */
  to?: string;
  /** What running text and labels call it, such as "the Tadpoles Nebula" and "Tadpoles Nebula". */
  name: string;
  label: string;
  /** How far away the photograph is set for it, in light-years: with several objects, the middle of their distances. */
  distance: number;
  /** The nearest and farthest of several objects' distances, or nothing for one object. */
  between?: [number, number];
  /** The outline around all of it, and around each object in it. */
  outline?: ObjectInView["outline"];
  each: ObjectInView["outline"][];
}

/**
 * Where the 3D view can travel: the photographed object first, then each
 * object with a trip of its own. Nothing when there's only the one, so
 * there's nothing to choose.
 */
export function destinationsOf(scene: Scene): Destination[] {
  const others = scene.others ?? [];
  const trips = others.flatMap(({ simbad, trip }) =>
    trip?.to === simbad
      ? {
          ...trip,
          each: others
            .filter((object) => object.trip?.to === trip.to)
            .map(({ outline }) => outline),
        }
      : [],
  );
  if (!trips.length) return [];
  const outline = others.find((object) => object.photographed)?.outline;
  const photographed: Destination = {
    name: scene.name,
    label: labelName(scene.name),
    distance: scene.distance,
    outline,
    each: outline ? [outline] : [],
  };
  return [photographed, ...trips];
}

/** The scene with the photograph set at a destination's distance. */
export const sceneSetAt = (
  scene: Scene,
  { name, distance, between }: Destination,
): Scene => ({ ...scene, name, distance, between });

/**
 * The place on the way to another destination where the photograph looks as
 * it does from `place`: the same share of the way there.
 */
export const placeOnWayTo = <Place extends { lightYears: number }>(
  place: Place,
  from: Destination,
  to: Destination,
): Place => ({
  ...place,
  lightYears: Math.round((place.lightYears * to.distance) / from.distance),
});

const toTwoFigures = (lightYears: number) =>
  markName(Number(lightYears.toPrecision(2)));

/** How far away a destination is, in words, as "11,000 light-years", or for several objects, "6,500–7,300 light-years". */
export function lightYearsTo({ distance, between }: Destination) {
  const ends = (between ?? [distance]).map(toTwoFigures);
  return `${[...new Set(ends)].join("–")} light-years`;
}

/** How far away the photograph is when it's set for a destination, in words. */
export const lightYearsSetAt = ({ distance }: Destination) =>
  `${toTwoFigures(distance)} light-years`;

// An outline goes around an object's faint edge, so the reader aims at the
// object within this share of it. Chosen by eye.
const BRIGHT = 0.75;
// The radius of the smallest area to aim at, in pixels of the stage, so a
// fingertip can hit a small object.
const FINGERTIP = 28;

/**
 * Whether a pixel of the photograph is on the object inside an outline, where
 * a pixel of the stage spans `scale` of the photograph's.
 */
export function isAimedAt(
  { rx, ry, ...outline }: ObjectInView["outline"],
  pixel: number[],
  scale: number,
) {
  const large = (radius: number) =>
    Math.max(radius * BRIGHT, FINGERTIP * scale);
  return isInside(
    inRadians({ ...outline, rx: large(rx), ry: large(ry) }),
    pixel,
  );
}

/**
 * The destination the reader aims at with a pixel of the photograph, where a
 * pixel of the stage spans `scale` of the photograph's.
 */
export function aimedAt(
  destinations: Destination[],
  [x, y]: number[],
  scale: number,
): Destination | undefined {
  return destinations
    .flatMap((destination) =>
      destination.each
        .filter((outline) => isAimedAt(outline, [x, y], scale))
        .map((at) => ({ destination, off: Math.hypot(at.x - x, at.y - y) })),
    )
    .toSorted((a, b) => a.off - b.off)[0]?.destination;
}

// Until the photograph has grown this many times, about four turns of a mouse
// wheel, the reader is still setting off.
const SETTING_OFF = 1.06;

/**
 * Where the reader is headed while they're setting off: another object once
 * they travel toward it, and otherwise where they already were, so passing
 * over the rest of the photograph changes nothing.
 */
export function headedWhileSettingOff(
  destinations: Destination[],
  current: Destination,
  {
    toward,
    scale,
    grown,
  }: {
    /** The photograph's pixel the reader travels toward, and how many of its pixels a pixel of the stage spans. */
    toward: number[];
    scale: number;
    /** How many times larger the photograph is than from Earth. */
    grown: number;
  },
): Destination {
  if (grown >= SETTING_OFF) return current;
  return aimedAt(destinations, toward, scale) ?? current;
}

// Before the reader seems to have come to look at an object, it fills at least
// this share of the stage's shorter side, the photograph has grown this many
// times, and the middle of the view, or the point they travel toward, is within
// this share of the way from the object's middle to its edge. Chosen by eye.
const FILLS = 0.4;
const GROWN = 1.3;
const CENTERED = 0.6;

/**
 * The object the reader has come to look at while the photograph is set at
 * another's distance, if there is one: large, and what they traveled toward
 * or near the middle of the stage. Scrolling keeps an object under the
 * pointer, so it may never come near the middle.
 */
export function shownAtAnother(
  destinations: Destination[],
  current: Destination,
  {
    middle,
    toward,
    grown,
    shorterSide,
  }: {
    /** The photograph's pixel in the middle of the view. */
    middle: number[];
    /** The one the reader traveled toward, if they traveled forward last. */
    toward?: number[];
    /** How many times larger the photograph is than from Earth. */
    grown: number;
    /** How many of the photograph's pixels the stage's shorter side spans. */
    shorterSide: number;
  },
): Destination | undefined {
  if (grown < GROWN) return undefined;
  const lookedAt = (point: number[]) => (destination: Destination) => {
    const { outline } = destination;
    if (!outline) return false;
    const { rx, ry } = outline;
    const central = { ...outline, rx: rx * CENTERED, ry: ry * CENTERED };
    const large = 2 * Math.sqrt(rx * ry) >= FILLS * shorterSide;
    return large && isInside(inRadians(central), point);
  };
  const at =
    (toward && destinations.find(lookedAt(toward))) ??
    destinations.find(lookedAt(middle));
  return at?.distance === current.distance ? undefined : at;
}
