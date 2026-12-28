/**
 * What an astrophotography image's page shows beyond the entry itself, from
 * the files the scripts save in its folder: its stars, the objects in its
 * photograph, and what its 3D view and side view need.
 */
import { compareStars } from "@/utils/compare-stars";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import type { SideViewData } from "@/components/images/side-view/side-view";
import config from "@/config.mjs";
import { hasTrip } from "@/utils/sky/trip-sky";
import {
  degreesPerPixel,
  readStars,
  readStarsHeader,
  STARS_HEADER_BYTES,
  STARS_PER_GROUP,
  type DistantLight,
  type StarDetails,
} from "@/utils/stars";
import { depthLayers, type DepthLayers } from "@/utils/depth-layers";
import { type Catalog, type CatalogObject } from "@/utils/object-size";
import {
  markingHidden,
  shownBehind,
  type ObjectBehind,
} from "@/utils/galaxies-behind";
import { LABEL_CHOICES_FILE, type LabelChoices } from "@/utils/label-choices";
import {
  labelName,
  nameInText,
  outlineOnPhotograph,
  tracedOutline,
  type OtherObject,
  type TracedOutline,
} from "@/utils/other-objects";
import type { OutlinesToEdit } from "@/components/images/viewer/outline-edit";
import type { Size } from "@/utils/measured-pixels";
import { imageHref, type ImageEntry } from "@/entries";

/**
 * Where on disk an image's stars are, if it has a 3D view and
 * `npm run stars` has fetched them into its folder.
 */
export function starFileOf(image: ImageEntry) {
  if (!image.data.depth || !image.filePath) return undefined;
  const file = path.join(path.dirname(image.filePath), "stars.bin");
  if (!fs.existsSync(file)) return undefined;
  checkPlacedOn(file, image.data.image);
  return file;
}

// Stars are placed in the photograph file's pixels, so a copy of another
// size needs them fetched again.
function checkPlacedOn(file: string, { width, height }: Size) {
  const header = new Uint8Array(STARS_HEADER_BYTES);
  const opened = fs.openSync(file, "r");
  try {
    fs.readSync(opened, header);
  } finally {
    fs.closeSync(opened);
  }
  const { placedOn } = readStarsHeader(header.buffer);
  if (placedOn.width !== width || placedOn.height !== height) {
    throw new Error(
      `${file} was fetched for a ${placedOn.width}×${placedOn.height} photograph, but the entry's is ${width}×${height} now. Run npm run stars again for this image.`,
    );
  }
}
/** The address the browser fetches an image's stars from. */
export const starsHref = (image: ImageEntry) => `${imageHref(image)}/stars.bin`;

/** The points of light beyond our galaxy that `npm run stars` found missing from an image's starless photograph. */
export function distantLightsOf(image: ImageEntry): DistantLight[] {
  const stars = starFileOf(image);
  if (!stars) return [];
  const file = path.join(path.dirname(stars), "distant-lights.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
}

/**
 * Whether an image's 3D view starts with a trip in from the ground: it needs
 * star data, and a photograph that climbs high enough at the site's latitude.
 */
export function hasTripSky(image: ImageEntry) {
  const solve = image.data["plate-solve"];
  if (!solve || !starFileOf(image)) return false;
  const { width, height } = image.data.image;
  return hasTrip(solve, width, height, config.latitude);
}
/** Whether an image's side view has star data to draw its stars from. */
export const hasSideStars = (image: ImageEntry) =>
  Boolean(image.data["side-view"] && depthLayersOf(image) && starFileOf(image));
/** The address the browser fetches an image's side-view stars from once they're shown. */
const sideStarsHref = (image: ImageEntry) =>
  `${imageHref(image)}/side-stars.bin`;

/** The address the browser fetches the sky an image's trip starts from. */
export const tripSkyHref = (image: ImageEntry) =>
  `${imageHref(image)}/sky.json`;

/**
 * Where on disk an image's star details are, if `npm run stars` saved them
 * beside its stars.
 */
export function starDetailsFileOf(image: ImageEntry) {
  const stars = starFileOf(image);
  if (!stars) return undefined;
  const file = path.join(path.dirname(stars), "star-details.json");
  return fs.existsSync(file) ? file : undefined;
}
/** The address the browser fetches each group of an image's star details under. */
export const starDetailsHref = (image: ImageEntry) =>
  `${imageHref(image)}/stars`;

/**
 * An image's star details, with the stars beside them. They must list the
 * same stars in the same order, or the viewer would describe the wrong star,
 * so a mismatch stops the build.
 */
export function starsWithDetails(file: string) {
  const details: StarDetails[] = JSON.parse(fs.readFileSync(file, "utf8"));
  const stars = readStars(
    new Uint8Array(fs.readFileSync(path.join(path.dirname(file), "stars.bin")))
      .buffer,
  );
  if (details.length !== stars.count) {
    throw new Error(
      `${file} has ${details.length} stars, but the stars.bin beside it has ${stars.count}. Run npm run stars again for this image.`,
    );
  }
  compareStars(stars, details);
  return { stars, details };
}

/** An image's star details, split into the groups the site serves them in. */
export function starDetailGroups(file: string) {
  const all = starsWithDetails(file).details;
  return Array.from(
    { length: Math.ceil(all.length / STARS_PER_GROUP) },
    (_, group) =>
      all.slice(group * STARS_PER_GROUP, (group + 1) * STARS_PER_GROUP),
  );
}

/** What's been chosen in the dev server's viewer about how an image's objects are labeled. */
export function labelChoicesOf(image: ImageEntry): LabelChoices {
  if (!image.filePath) return {};
  const file = path.join(path.dirname(image.filePath), LABEL_CHOICES_FILE);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
}

/**
 * The galaxies and quasars far behind an image's photographed object that
 * `npm run catalog` saved in its folder, if any. The dev server keeps those
 * hidden in the viewer, so they can be shown again.
 */
function objectsBehindIn(folder: string, hidden?: string[]): ObjectBehind[] {
  const file = path.join(folder, "behind.json");
  if (!fs.existsSync(file)) return [];
  const objects = markingHidden<ObjectBehind>(
    JSON.parse(fs.readFileSync(file, "utf8")),
    hidden,
  );
  return import.meta.env.DEV ? objects : shownBehind(objects);
}

/**
 * What `npm run catalog` has fetched into an image's folder about its
 * photographed object, about the other objects its entry lists, and about
 * the galaxies and quasars far behind it that show in the photograph. An
 * object missing from the file stops the build, since it was renamed or
 * added after the file was fetched.
 */
export function catalogOf(image: ImageEntry): {
  size?: CatalogObject;
  others: OtherObject[];
  behind: ObjectBehind[];
} {
  const { simbad, others = [] } = image.data.object ?? {};
  const none = { others: [], behind: [] };
  if (!simbad || !image.filePath) return none;
  const folder = path.dirname(image.filePath);
  const file = path.join(folder, "catalog.json");
  if (!fs.existsSync(file)) return none;
  const catalog: Catalog = JSON.parse(fs.readFileSync(file, "utf8"));
  const saved = (name: string) => {
    const object = catalog[name];
    if (!object) {
      throw new Error(
        `${file} has nothing about ${name}. Run npm run catalog again for this image.`,
      );
    }
    return object;
  };
  return {
    size: saved(simbad),
    others: others.map((other) => ({ ...other, catalog: saved(other.simbad) })),
    behind: objectsBehindIn(folder, labelChoicesOf(image).hidden),
  };
}

/**
 * The photographed object, for the viewer to label first among the other
 * objects its entry lists. An image whose entry lists none gets no labels
 * for it either, since the photograph shows nothing else to tell it apart
 * from.
 */
export function photographedObjectOf(
  image: ImageEntry,
): OtherObject | undefined {
  const {
    simbad,
    type,
    distance,
    outline,
    others = [],
  } = image.data.object ?? {};
  const { size } = catalogOf(image);
  if (!others.length || !simbad || !type || !size) return undefined;
  return {
    simbad,
    name: photographedName(image),
    type,
    catalog: size,
    distance,
    outline,
  };
}

/**
 * What an image's side view places along the line from Earth, for an
 * image with a plate solve and its object's distance. Each object's outline
 * and distance come from the entry when it gives them, and otherwise from
 * what `npm run catalog` fetched.
 */
export function depthLayersOf(image: ImageEntry) {
  const solve = image.data["plate-solve"];
  const { distance, outline, others = [] } = image.data.object ?? {};
  const catalog = catalogOf(image);
  if (!solve || !distance || !(outline || catalog.size)) return undefined;
  const fetched = new Map(
    catalog.others.map(({ simbad, catalog }) => [simbad, catalog]),
  );
  const stars = starFileOf(image);
  // Worked out once, since every image the side view loads needs them, and
  // decoding the stars takes a while.
  let worked: DepthLayers | undefined;
  return () =>
    (worked ??= depthLayers({
      objects: [
        {
          name: labelName(photographedName(image)),
          distance,
          outline,
          catalog: catalog.size,
        },
        ...others
          .filter((other) => !other["hide-in-side-view"])
          .map((other) => ({
            name: labelName(nameInText(other)),
            distance: other.distance,
            outline: other.outline,
            catalog: fetched.get(other.simbad),
            ...(other["trip-in-3d"] && { trip: other.simbad }),
            ...(other["trip-in-3d-with"] && {
              trip: other["trip-in-3d-with"],
            }),
          })),
      ],
      behind: shownBehind(catalog.behind),
      stars: stars
        ? readStars(new Uint8Array(fs.readFileSync(stars)).buffer)
        : undefined,
      solve,
      width: image.data.image.width,
      height: image.data.image.height,
    }));
}

/**
 * The outlines the dev server's outline editor draws over an image's
 * photograph: the photographed object's and each other object's, from the
 * entry when it traces one, and otherwise from the catalog, in the file's
 * pixels. An object with neither starts as a circle in the middle, and so
 * does a new place worth finding.
 */
export function outlinesToEditOf(image: ImageEntry): OutlinesToEdit {
  const solve = image.data["plate-solve"];
  const { outline, others = [] } = image.data.object ?? {};
  const catalog = catalogOf(image);
  const { width, height } = image.data.image;
  const placeholder = { x: width / 2, y: height / 2, rx: 100, ry: 100 };
  const start = (traced?: TracedOutline, fetched?: CatalogObject) =>
    traced
      ? { outline: tracedOutline(traced), from: "entry" as const }
      : fetched && solve
        ? {
            outline: outlineOnPhotograph(fetched, solve),
            from: "catalog" as const,
          }
        : {
            outline: { ...placeholder, rotation: 0 },
            from: "nowhere" as const,
          };
  return {
    scale: image.measuredScale,
    objects: [
      {
        name: labelName(photographedName(image)),
        under: "object:",
        ...start(outline, catalog.size),
      },
      ...others.map((other, i) => ({
        name: labelName(nameInText(other)),
        under: `- simbad: ${other.simbad}`,
        ...start(other.outline, catalog.others[i]?.catalog),
      })),
      ...(image.data["worth-finding"] ?? [])
        .filter((pick) => pick.outline)
        .map(({ name, outline }) => ({
          name,
          under: `- name: ${name}`,
          ...start(outline),
        })),
      { name: "A new place", under: "- name: …", ...start() },
    ],
  };
}

/**
 * What running text calls an image's photographed object, such as "the
 * Pinwheel Galaxy": its own name, when the title names more than the object,
 * or else the title.
 */
export const photographedName = (image: ImageEntry) =>
  (image.data.object?.name ?? image.data.title).replace(/^The /, "the ");

/**
 * What an image's side view shows, if its entry has one. An entry with a
 * side view but without what it needs stops the build.
 */
export function sideViewOf(image: ImageEntry): SideViewData | undefined {
  const sideView = image.data["side-view"];
  if (!sideView) return undefined;
  const { "hide-stars": hideStars, ...shown } = sideView;
  const solve = image.data["plate-solve"];
  const layers = depthLayersOf(image);
  if (!solve || !layers) {
    throw new Error(
      `${image.id} has a side-view, which needs a plate-solve, the object's distance, and its outline, either from the entry's outline or from what npm run catalog fetched.`,
    );
  }
  const { image: photograph, depth } = image.data;
  return {
    ...shown,
    hideStars,
    layers,
    photograph: depth?.starless ?? photograph,
    withStars: photograph,
    file: photographFileOf(image),
    width: photograph.width,
    height: photograph.height,
    angle: (degreesPerPixel(solve) * photograph.width * Math.PI) / 180,
    images: `${imageHref(image)}/side`,
    stars: hasSideStars(image) ? sideStarsHref(image) : undefined,
  };
}

// Where on disk the photograph the side view cuts its objects out of is:
// the starless one, if the image has one. Astro's image metadata doesn't
// say, so this reads the paths the entry gives.
function photographFileOf(image: ImageEntry) {
  const file = image.filePath!;
  const { image: photograph, depth } = parse(
    fs.readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)![1],
  );
  return path.resolve(path.dirname(file), depth?.starless ?? photograph);
}
