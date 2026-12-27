/** Where a link in an image's text opens the viewer: with what its sentence mentions shown or chosen, or with every object labeled. */
import type { TracedOutline } from "@/utils/other-objects";
import {
  pixelToSky,
  type PlateSolve,
  type StarDetails,
  type Stars,
} from "@/utils/stars";
import { withGreekLetters } from "./shared/star-description/names";
import type { Group, SkyPoint } from "./shared/group";
import type { Paper, ThingToFind } from "./shared/pick";
import {
  depthAddressOf,
  LABELED_PHOTO_ADDRESS,
  photoAddressOf,
  SIDE_ADDRESS,
} from "./shared/viewer-address";

/** What an image's photograph can show, for checking the links in its text. */
export interface InPhotograph {
  /** The SIMBAD names of the objects the entry lists, and of the quasars behind. */
  objects: string[];
  /** The SIMBAD names of the galaxies behind that the photograph labels. */
  behind: string[];
  /** Where a star is on the sky, by any name it's known by, for an image with star data. */
  starNamed?: (name: string) => SkyPoint | undefined;
  /** The SIMBAD names of the objects with a 3D trip of their own, for an image with star data. */
  trips?: string[];
  /** Whether the viewer has a side view. */
  side?: boolean;
}

export interface PhotographLinkProps {
  /** Objects' names in SIMBAD, separated by commas. */
  object?: string;
  /** Stars' names, separated by commas. */
  star?: string;
  /** Shows the galaxies behind. */
  behind?: boolean;
  /** Opens the side view, which pulls the photograph apart along the line from Earth. */
  side?: boolean;
  /** Opens the 3D view on the trip to one object, by its name in SIMBAD. */
  trip?: string;
}

const listIn = (names = "") =>
  names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

/**
 * The viewer's address for a link in an image's text. One object or star is
 * chosen, with its panel open, and so is the only galaxy behind. Several are
 * shown together with none chosen. With none at all, every object is labeled.
 * `photograph` is missing outside an image's text. A name the photograph
 * can't show stops the build, since the link would open the viewer without it.
 */
export function photographLinkAddress(
  { object, star, behind = false, side = false, trip }: PhotographLinkProps,
  photograph: InPhotograph | undefined,
) {
  if (!photograph) {
    throw new Error(
      "<PhotographLink> works only in an image's text, since it opens that image's photograph.",
    );
  }
  if (side) {
    if (!photograph.side) {
      throw new Error(
        "<PhotographLink side> opens the side view, but the image has none. Give it a side-view in its front matter.",
      );
    }
    return SIDE_ADDRESS;
  }
  if (trip !== undefined) {
    if (!photograph.trips?.includes(trip)) {
      throw new Error(
        `<PhotographLink trip="${trip}"> opens a 3D trip the image doesn't have. ` +
          `Use the SIMBAD name of an object the entry gives trip-in-3d, in an image with star data. Trips: ${photograph.trips?.join(", ") || "none"}.`,
      );
    }
    return depthAddressOf({ to: trip });
  }
  if (!behind && listIn(object).length + listIn(star).length === 0)
    return LABELED_PHOTO_ADDRESS;
  const { objects, stars } = thingsNamed(
    { object, star },
    photograph,
    (kind, name) => `<PhotographLink ${kind}="${name}">`,
  );
  if (behind && photograph.behind.length === 0) {
    throw new Error(
      "<PhotographLink behind> shows the galaxies behind, but the photograph labels none. Run npm run catalog for this image, or leave out behind.",
    );
  }

  const named = new Set([...(behind ? photograph.behind : []), ...objects]);
  if (named.size + stars.length === 1)
    return photoAddressOf({ object: [...named][0], star: stars[0] });
  const group: Group = {};
  if (behind) group.behind = true;
  if (objects.length) group.objects = objects;
  if (stars.length) group.stars = stars;
  return photoAddressOf({ group });
}

/** An entry's list of what's worth finding, with each star's place on the sky. A name the photograph can't show stops the build. */
export const picksIn = (
  listed: {
    name: string;
    why: string;
    star?: string;
    object?: string;
    outline?: TracedOutline;
    paper?: Paper;
    wikipedia?: string;
    "photograph-only"?: boolean;
  }[],
  photograph: InPhotograph,
): ThingToFind[] =>
  listed.map((listing) => {
    const { name, why, star, object, outline, paper, wikipedia } = listing;
    const photographOnly = listing["photograph-only"];
    const { objects, stars } = thingsNamed(
      { object, star },
      photograph,
      (kind, named) => `The worth-finding ${kind} "${named}"`,
    );
    const pick = {
      name,
      why,
      stars,
      objects,
      paper,
      wikipedia,
      photographOnly,
    };
    return outline ? { ...pick, objects: [...objects, name], outline } : pick;
  });

/** The objects and stars that names mean. A name the photograph can't show is an error, which starts with what `written` says was written. */
function thingsNamed(
  { object, star }: { object?: string; star?: string },
  photograph: InPhotograph,
  written: (kind: "object" | "star", name: string) => string,
) {
  const objects = listIn(object);
  const labeled = [...photograph.objects, ...photograph.behind];
  for (const name of objects) {
    if (!labeled.includes(name)) {
      const known = labeled.length ? labeled.join(", ") : "none";
      throw new Error(
        `${written("object", name)} names an object the photograph doesn't label. ` +
          `Use its name in SIMBAD as the entry lists it under others, or as behind.json lists a galaxy or quasar that labels.json doesn't hide. Labeled: ${known}.`,
      );
    }
  }
  const stars = listIn(star).map((name) => {
    const point = photograph.starNamed?.(name);
    if (!point) {
      throw new Error(
        photograph.starNamed
          ? `${written("star", name)} names a star the image's star data doesn't list. Use its main name in SIMBAD, or the name its panel calls it by.`
          : `${written("star", name)} needs the image's star data, which npm run stars fetches.`,
      );
    }
    return point;
  });
  return { objects, stars };
}

/**
 * The viewer's address for showing the objects a photograph labels, given by
 * their names in SIMBAD. Only one is chosen rather than labeled, so its name
 * and panel show: a galaxy behind gets no name while the labels are on.
 */
export const labeledObjectsAddress = (names: string[]) =>
  names.length === 1
    ? photoAddressOf({ object: names[0] })
    : LABELED_PHOTO_ADDRESS;

type PlacedStars = Pick<Stars, "x" | "y" | "placedOn">;

/**
 * Finds a star in an image's star data by its main name in SIMBAD, as in
 * "HD 46150" or "ksi Per", by that name with its Greek letter, as in
 * "ξ Per", or by the name its panel calls it by, as in "Menkib". The star
 * data is read with `read` only when a name is first looked up, since most
 * images' text names no star. The data has stars just outside the photograph
 * too, and naming one stops the build.
 */
export function starFinderByName(
  read: () => { stars: PlacedStars; details: StarDetails[] },
  solve: PlateSolve,
) {
  let found: { stars: PlacedStars; byName: Map<string, number> };
  function readNames() {
    const { stars, details } = read();
    const byName = new Map<string, number>();
    details.forEach(({ simbad, alias }, star) => {
      for (const name of [simbad, alias]) {
        if (!name) continue;
        for (const spelling of [name, withGreekLetters(name)])
          if (!byName.has(spelling)) byName.set(spelling, star);
      }
    });
    return { stars, byName };
  }
  return (name: string): SkyPoint | undefined => {
    found ??= readNames();
    const star = found.byName.get(name);
    if (star === undefined) return undefined;
    const [x, y] = [found.stars.x[star], found.stars.y[star]];
    const { width, height } = found.stars.placedOn;
    if (x < 0 || y < 0 || x > width || y > height)
      throw new Error(
        `The star "${name}" is just outside the photograph, so a reader can't find it there.`,
      );
    const [ra, dec] = pixelToSky(solve, x, y);
    return { ra, dec };
  };
}
