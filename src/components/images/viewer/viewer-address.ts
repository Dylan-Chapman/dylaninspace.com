/** Reads and writes the part of the viewer's address after the #. */
// For example, #3d?ly=3270&ra=98.0123&dec=4.9061&star=98.11234,4.71556,
// #3d?ly=1200000&ra=210.8023&dec=54.3489&object=NGC%205474, or, with the
// objects labeled, #photograph?object=NGC%205474&labels.
import type { View } from "../depth/depth-view";

/** The viewer's id, which its address names. */
export const VIEWER_ID = "photograph";
const PHOTO_ADDRESS = `#${VIEWER_ID}`;
const DEPTH_ADDRESS = "#3d";

export const isDepthAddress = (hash: string) =>
  hash === DEPTH_ADDRESS || hash.startsWith(`${DEPTH_ADDRESS}?`);

export const isPhotoAddress = (hash: string) =>
  hash === PHOTO_ADDRESS || hash.startsWith(`${PHOTO_ADDRESS}?`);

/** Whether `hash` opens the viewer. Without a 3D view, a 3D address is like any other. */
export const isViewerAddress = (hash: string, has3d: boolean) =>
  isPhotoAddress(hash) || (has3d && isDepthAddress(hash));

const valuesIn = (hash: string) =>
  new URLSearchParams(hash.slice(hash.indexOf("?") + 1 || hash.length));

/** The photograph's address, with the object chosen on it, if any. */
export const photoAddressOf = ({ object }: View) =>
  object
    ? `${PHOTO_ADDRESS}?object=${encodeURIComponent(object)}`
    : PHOTO_ADDRESS;

/** An address of the viewer's, with the objects labeled or not. */
export function withLabels(address: string, labels: boolean) {
  const [view, values = ""] = address.split("?");
  const kept = values.split("&").filter((value) => value && value !== "labels");
  if (labels) kept.push("labels");
  return kept.length > 0 ? `${view}?${kept.join("&")}` : view;
}

export const LABELED_PHOTO_ADDRESS = withLabels(PHOTO_ADDRESS, true);

/** Whether a viewer's address asks for the objects to be labeled. */
export const labelsIn = (hash: string) =>
  (isPhotoAddress(hash) || isDepthAddress(hash)) &&
  valuesIn(hash).has("labels");

export function depthAddressOf({ place, star, object, sky }: View) {
  const parts: string[] = [];
  // On the ground, at the trip's start, it's just `sky`, so a link can open it.
  if (sky !== undefined) parts.push(sky > 0 ? `sky=${sky}` : "sky");
  if (place) {
    parts.push(
      `ly=${place.lightYears}&ra=${place.ra.toFixed(4)}&dec=${place.dec.toFixed(4)}`,
    );
  }
  // A star is given more precisely than the middle of the view, so it still
  // names one star among others close to it on the sky.
  if (star) parts.push(`star=${star.ra.toFixed(5)},${star.dec.toFixed(5)}`);
  if (object) parts.push(`object=${encodeURIComponent(object)}`);
  return parts.length ? `${DEPTH_ADDRESS}?${parts.join("&")}` : DEPTH_ADDRESS;
}

// A value left empty counts as missing, where Number would read it as 0.
const numberIn = (text: string | null) =>
  text?.trim() ? Number(text) : Number.NaN;

/**
 * What a viewer's address asks to see. The photograph's address gives only
 * a chosen object. In a 3D address, a place counts only if it's given in
 * full; without one, it's Earth.
 */
export function viewIn(hash: string): View {
  const values = valuesIn(hash);
  const object = values.get("object")?.trim();
  if (isPhotoAddress(hash)) return object ? { object } : {};
  if (!isDepthAddress(hash)) return {};
  const view: View = {};
  const [lightYears, ra, dec] = ["ly", "ra", "dec"].map((name) =>
    numberIn(values.get(name)),
  );
  if ([lightYears, ra, dec].every(Number.isFinite))
    view.place = { lightYears, ra, dec };
  const star = (values.get("star") ?? "").split(",").map(numberIn);
  if (star.length === 2 && star.every(Number.isFinite))
    view.star = { ra: star[0], dec: star[1] };
  if (object) view.object = object;
  const sky = values.get("sky");
  if (sky !== null && !view.place) {
    const through = sky.trim() ? Number(sky) : 0;
    if (Number.isFinite(through)) view.sky = Math.min(1, Math.max(0, through));
  }
  return view;
}
