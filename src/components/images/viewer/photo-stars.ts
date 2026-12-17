/** The stars on the viewer's photograph: finding one by where it is on the sky, its ring and name, and what the panel says about it. */
import { pixelToSky, readStars, type Stars } from "@/utils/stars";
import type { Scene } from "../depth/depth-view";
import { NOTICEABLE, starOnSky } from "../depth/find-star";
import { distanceTag } from "../depth/star-description/distance";
import { nameOf } from "../depth/star-description/simbad";
import { starDetailsFrom } from "../depth/star-details";
import { reachOnPhotograph, starRingRadius } from "../depth/star-light";
import type { SkyPoint } from "../group";

type StarScene = Pick<
  Scene,
  "stars" | "details" | "distance" | "name" | "galaxy" | "plateSolve"
>;

interface StarMark {
  ring: SVGGElement;
  label: HTMLElement;
  /** The star's main name in SIMBAD, once its details arrive, if it has one. */
  simbad?: string;
}

/** Sets up the stars on the photograph, for an image with star data, or returns nothing. */
export function photoStars(
  dialog: HTMLDialogElement,
  {
    onName,
    onRenamed,
  }: {
    /** Called when the reader chooses a star by its name, which is a button, with the keyboard. */
    onName: (star: number) => void;
    /** Called when a star's name arrives with its details, so the names can be placed again. */
    onRenamed: () => void;
  },
) {
  const layer = dialog.querySelector<HTMLElement>("[data-photo-stars]");
  if (!layer || !dialog.dataset.depth) return undefined;
  const scene: StarScene = JSON.parse(dialog.dataset.depth);
  const rings = layer.querySelector<SVGSVGElement>("[data-star-rings]")!;
  const template =
    layer.querySelector<HTMLTemplateElement>("[data-star-mark]")!;
  const detailsOf = starDetailsFrom(scene.details);
  const marks = new Map<number, StarMark>();
  let stars: Stars | undefined;
  let loading: Promise<Stars | undefined> | undefined;
  let scale = 1;

  // The stars are fetched only once a star is asked for, since most readers
  // never choose one on the photograph. A fetch that fails is tried again
  // the next time.
  function load() {
    loading ??= fetch(scene.stars)
      .then((response) => {
        if (!response.ok) throw new Error(`No stars at ${scene.stars}`);
        return response.arrayBuffer();
      })
      .then((buffer) => (stars = readStars(buffer)))
      .catch((error) => {
        console.error(error);
        loading = undefined;
        return undefined;
      });
    return loading;
  }

  const radiusOf = (star: number) =>
    starRingRadius(reachOnPhotograph(stars!, star, scale, NOTICEABLE));

  function sizeRing(star: number, { ring }: StarMark) {
    for (const circle of ring.querySelectorAll("circle"))
      circle.setAttribute("r", String(radiusOf(star) / scale));
  }

  function add(star: number): StarMark {
    const copy = template.content.cloneNode(true) as DocumentFragment;
    const ring = copy.querySelector("g")!;
    const label = copy.querySelector<HTMLElement>("[data-star-label]")!;
    const [x, y] = [stars!.x[star], stars!.y[star]];
    for (const circle of ring.querySelectorAll("circle")) {
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", String(y));
    }
    rings.append(ring);
    layer!.append(label);
    const name = label.querySelector<HTMLElement>("[data-object-name]")!;
    name.addEventListener("click", (event) => {
      if (event.detail === 0) onName(star);
    });
    const mark: StarMark = { ring, label };
    sizeRing(star, mark);
    // A star with no name, which only the 3D view can choose, is tagged
    // with its distance there, so it's tagged the same way here.
    name.textContent = distanceTag({
      likely: stars!.distance[star],
      nearest: stars!.nearest[star],
      farthest: stars!.farthest[star],
    });
    detailsOf(star).then((details) => {
      mark.simbad = details?.simbad;
      const named = nameOf(details);
      if (!named) return;
      name.textContent = named;
      onRenamed();
    });
    return mark;
  }

  return {
    /** The stars at points of the sky, once the stars have loaded, or -1 for a point with none. */
    async find(points: SkyPoint[]) {
      const loaded = points.length > 0 ? await load() : stars;
      return points.map((point) =>
        loaded ? starOnSky(loaded, scene.plateSolve, point) : -1,
      );
    },

    /** Where a star that has been found is on the sky. */
    skyPointOf(star: number): SkyPoint {
      const [ra, dec] = pixelToSky(
        scene.plateSolve,
        stars!.x[star],
        stars!.y[star],
      );
      return { ra, dec };
    },

    /**
     * Rings and names the stars in `shown` and no others, marking the one
     * chosen and the one pointed at.
     */
    mark(shown: number[], { chosen = -1, hovered = -1 } = {}) {
      for (const [star, { ring, label }] of marks) {
        if (shown.includes(star)) continue;
        ring.remove();
        label.remove();
        marks.delete(star);
      }
      for (const star of shown) {
        let mark = marks.get(star);
        if (!mark) marks.set(star, (mark = add(star)));
        for (const element of [mark.ring, mark.label]) {
          element.toggleAttribute("data-chosen", star === chosen);
          element.toggleAttribute("data-hovered", star === hovered);
        }
      }
    },

    /** A shown star's name and its main name in SIMBAD, and where its ring is: its middle in pixels of the photograph, and its radius in pixels of the screen. */
    placeOf(star: number) {
      const mark = marks.get(star);
      return {
        label: mark?.label,
        simbad: mark?.simbad,
        x: stars!.x[star],
        y: stars!.y[star],
        radius: radiusOf(star),
      };
    },

    /** Sizes the rings for the photograph shown `to` times its size. */
    scale(to: number) {
      scale = to;
      for (const [star, mark] of marks) sizeRing(star, mark);
    },

    /** What the panel needs to describe a star. */
    async describe(star: number) {
      const details = await detailsOf(star);
      return {
        star: {
          likely: stars!.distance[star],
          nearest: stars!.nearest[star],
          farthest: stars!.farthest[star],
          magnitude: stars!.magnitude[star] / 1000,
          details,
        },
        photographed: {
          distance: scene.distance,
          name: scene.name ?? "the photographed object",
          galaxy: scene.galaxy ?? false,
        },
      };
    },
  };
}
