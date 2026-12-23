/** Reads and writes the part of the viewer's address after the #. */
// For example, #3d?ly=3270&ra=98.0123&dec=4.9061&star=98.11234,4.71556,
// #3d?ly=1200000&ra=210.8023&dec=54.3489&object=NGC%205474, a trip to one of
// the other objects as #3d?to=IC%20410&ly=9000&ra=80.1&dec=34.5, or, with the
// objects labeled, #photograph?object=NGC%205474&labels. A group a link
// shows repeats `show`, as in #photograph?show=NGC%205474&show=NGC%205477.
// The side view's address keeps what the photograph showed and chose, as in
// #side?object=NGC%205474&labels.
import type { View } from "./view";
import type { Group, SkyPoint } from "./group";

/** The viewer's id, which its address names. */
export const VIEWER_ID = "photograph";
const PHOTO_ADDRESS = `#${VIEWER_ID}`;
const DEPTH_ADDRESS = "#3d";
export const SIDE_ADDRESS = "#side";

const isAddressOf = (address: string) => (hash: string) =>
  hash === address || hash.startsWith(`${address}?`);
export const isDepthAddress = isAddressOf(DEPTH_ADDRESS);
export const isPhotoAddress = isAddressOf(PHOTO_ADDRESS);
const isSideAddress = isAddressOf(SIDE_ADDRESS);

/** The views of the viewer: the photograph, the 3D view and the side view. */
export type ViewerView = "photograph" | "3d" | "side";

/**
 * Which view `hash` opens the viewer on, or nothing if it doesn't open the
 * viewer. An image without a 3D view or a side view treats their addresses
 * like any other.
 */
export function viewerViewIn(
  hash: string,
  has: { depth: boolean; side: boolean },
): ViewerView | undefined {
  if (isPhotoAddress(hash)) return "photograph";
  if (has.depth && isDepthAddress(hash)) return "3d";
  if (has.side && isSideAddress(hash)) return "side";
  return undefined;
}

const valuesIn = (hash: string) =>
  new URLSearchParams(hash.slice(hash.indexOf("?") + 1 || hash.length));

const addressOf = (view: string, parts: string[]) =>
  parts.length ? `${view}?${parts.join("&")}` : view;

// A star is given more precisely than the middle of the view, so it still
// names one star among others close to it on the sky.
const starValue = ({ ra, dec }: SkyPoint) =>
  `${ra.toFixed(5)},${dec.toFixed(5)}`;

/** The parts of an address that show a group and name what's chosen. */
function shownParts({ group, star, object }: View) {
  const shown = [
    ...(group?.behind ? ["behind"] : []),
    ...(group?.objects ?? []).map(encodeURIComponent),
    ...(group?.stars ?? []).map(starValue),
  ];
  return [
    ...shown.map((value) => `show=${value}`),
    ...(star ? [`star=${starValue(star)}`] : []),
    ...(object ? [`object=${encodeURIComponent(object)}`] : []),
  ];
}

/** The photograph's address, with its group and the star or object chosen on it, if any. */
export const photoAddressOf = (view: View) =>
  addressOf(PHOTO_ADDRESS, shownParts(view));

/**
 * The side view's address, with what the photograph showed and chose, so
 * going back to the photograph brings them back.
 */
export const sideAddressOf = (view: View) =>
  addressOf(SIDE_ADDRESS, shownParts(view));

/**
 * The address for another star from where the reader is, which changes only
 * what's chosen, so going to it doesn't move them.
 */
export const addressForStar = (
  viewer: "photograph" | "3d",
  now: View,
  star: SkyPoint,
) =>
  (viewer === "3d" ? depthAddressOf : photoAddressOf)({
    ...now,
    object: undefined,
    star,
  });

/** An address of the viewer's, with the objects labeled or not. */
export function withLabels(address: string, labels: boolean) {
  const [view, values = ""] = address.split("?");
  const kept = values.split("&").filter((value) => value && value !== "labels");
  if (labels) kept.push("labels");
  return addressOf(view, kept);
}

export const LABELED_PHOTO_ADDRESS = withLabels(PHOTO_ADDRESS, true);

/** Whether a viewer's address asks for the objects to be labeled. */
export const labelsIn = (hash: string) =>
  (isPhotoAddress(hash) || isDepthAddress(hash) || isSideAddress(hash)) &&
  valuesIn(hash).has("labels");

export function depthAddressOf(view: View) {
  const { to, place, sky } = view;
  const parts: string[] = to ? [`to=${encodeURIComponent(to)}`] : [];
  // On the ground, at the trip's start, it's just `sky`, so a link can open it.
  if (sky !== undefined) parts.push(sky > 0 ? `sky=${sky}` : "sky");
  if (place) {
    parts.push(
      `ly=${place.lightYears}&ra=${place.ra.toFixed(4)}&dec=${place.dec.toFixed(4)}`,
    );
  }
  return addressOf(DEPTH_ADDRESS, [...parts, ...shownParts(view)]);
}

// A value left empty counts as missing, where Number would read it as 0.
const numberIn = (text: string | null) =>
  text?.trim() ? Number(text) : Number.NaN;

/** A star's right ascension and declination, as "ra,dec", or nothing if it isn't one. */
function starIn(text: string | null): SkyPoint | undefined {
  const values = (text ?? "").split(",").map(numberIn);
  return values.length === 2 && values.every(Number.isFinite)
    ? { ra: values[0], dec: values[1] }
    : undefined;
}

function groupIn(values: URLSearchParams): Group | undefined {
  const group: Group = {};
  for (const value of values.getAll("show").map((it) => it.trim())) {
    const star = starIn(value);
    if (value === "behind") group.behind = true;
    else if (star) (group.stars ??= []).push(star);
    else if (value) (group.objects ??= []).push(value);
  }
  return Object.keys(group).length ? group : undefined;
}

/**
 * What a viewer's address asks to see. The photograph's and the side view's
 * addresses give only what's shown and chosen. In a 3D address, a place
 * counts only if it's given in full; without one, it's Earth.
 */
export function viewIn(hash: string): View {
  if (![isPhotoAddress, isDepthAddress, isSideAddress].some((is) => is(hash)))
    return {};
  const values = valuesIn(hash);
  const view: View = {};
  const group = groupIn(values);
  if (group) view.group = group;
  const star = starIn(values.get("star"));
  if (star) view.star = star;
  const object = values.get("object")?.trim();
  if (object) view.object = object;
  if (!isDepthAddress(hash)) return view;
  const to = values.get("to")?.trim();
  if (to) view.to = to;
  const [lightYears, ra, dec] = ["ly", "ra", "dec"].map((name) =>
    numberIn(values.get(name)),
  );
  if ([lightYears, ra, dec].every(Number.isFinite))
    view.place = { lightYears, ra, dec };
  const sky = values.get("sky");
  if (sky !== null && !view.place) {
    const through = sky.trim() ? Number(sky) : 0;
    if (Number.isFinite(through)) view.sky = Math.min(1, Math.max(0, through));
  }
  return view;
}
