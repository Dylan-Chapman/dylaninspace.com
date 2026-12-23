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
  /** Whether it's more than one object. */
  several: boolean;
  /** How far away it is, in light-years. */
  distance: number;
  outline?: ObjectInView["outline"];
}

/**
 * Where the 3D view can travel: the photographed object first, then each
 * object with a trip of its own. Nothing when there's only the one, so
 * there's nothing to choose.
 */
export function destinationsOf(scene: Scene): Destination[] {
  const others = scene.others ?? [];
  const trips = others.flatMap(({ simbad, trip }) =>
    trip?.to === simbad ? [trip] : [],
  );
  if (!trips.length) return [];
  const photographed: Destination = {
    name: scene.name,
    label: labelName(scene.name),
    several: false,
    distance: scene.distance,
    outline: others.find((object) => object.photographed)?.outline,
  };
  return [photographed, ...trips];
}

/** The scene with the photograph set at a destination's distance. */
export const sceneSetAt = (
  scene: Scene,
  { name, distance }: Destination,
): Scene => ({ ...scene, name, distance });

/** How far away a destination is, in words, as "11,000 light-years". */
export const lightYearsTo = ({ distance }: Destination) =>
  `${markName(Number(distance.toPrecision(2)))} light-years`;

/** The destination at a pixel of the photograph, or within `reach` pixels of it, whose middle is nearest. */
export function destinationAt(
  destinations: Destination[],
  [x, y]: number[],
  reach: number,
): Destination | undefined {
  const off = ({ outline }: Destination) =>
    outline ? Math.hypot(outline.x - x, outline.y - y) : Infinity;
  return destinations
    .filter(
      ({ outline }) => outline && isInside(inRadians(outline), [x, y], reach),
    )
    .toSorted((a, b) => off(a) - off(b))[0];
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
    reach,
    grown,
  }: {
    /** The photograph's pixel the reader travels toward, and how near it an object counts. */
    toward: number[];
    reach: number;
    /** How many times larger the photograph is than from Earth. */
    grown: number;
  },
): Destination {
  if (grown >= SETTING_OFF) return current;
  return destinationAt(destinations, toward, reach) ?? current;
}

// Before the reader seems to have come to look at an object, it fills at least
// this share of the stage's shorter side, the photograph has grown this many
// times, and the middle of the view is within this share of the way from the
// object's middle to its edge. Chosen by eye.
const FILLS = 0.4;
const GROWN = 1.3;
const CENTERED = 0.6;

/**
 * The object the reader has come to look at while the photograph is set at
 * another's distance, if there is one: large and near the middle of
 * the stage.
 */
export function shownAtAnother(
  destinations: Destination[],
  current: Destination,
  {
    middle,
    grown,
    shorterSide,
  }: {
    /** The photograph's pixel in the middle of the view. */
    middle: number[];
    /** How many times larger the photograph is than from Earth. */
    grown: number;
    /** How many of the photograph's pixels the stage's shorter side spans. */
    shorterSide: number;
  },
): Destination | undefined {
  const at = destinationAt(destinations, middle, 0);
  if (!at?.outline || at.distance === current.distance) return undefined;
  const { rx, ry } = at.outline;
  const central = inRadians({
    ...at.outline,
    rx: rx * CENTERED,
    ry: ry * CENTERED,
  });
  const large = 2 * Math.sqrt(rx * ry) >= FILLS * shorterSide;
  return grown >= GROWN && large && isInside(central, middle) ? at : undefined;
}
