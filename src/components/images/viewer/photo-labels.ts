/** Choosing a labeled object, or a star or object a link shows, on the viewer's photograph, to read about it in the panel. */
import type { ObjectInView } from "@/utils/other-objects";
import type { View } from "../depth/depth-view";
import { canPointInside, ringAround, smallestAt } from "../depth/outline";
import { stepThrough, type SkyPoint } from "../group";
import { labelChoices } from "../panel/label-choices";
import { pointOn } from "../point-on";
import { reachOf } from "../pointer-reach";
import { photoGroup } from "./photo-group";
import { outlineName, placeNamesOnPhoto, type PlacedName } from "./photo-names";
import { photoPanel } from "./photo-panel";
import { photoStars } from "./photo-stars";
import type { PhotoZoom } from "./photo-zoom";
import { partsOf } from "./viewer-parts";

export function photoLabels(
  dialog: HTMLDialogElement,
  zoom: PhotoZoom,
  /** Called when the reader chooses an object or a star, or deselects it. */
  onChoose: () => void,
) {
  const part = partsOf(dialog);
  const stage = part("stage");
  const marks = dialog.querySelector<HTMLElement>("[data-photo-marks]");
  const labels = dialog.querySelector<HTMLElement>("[data-photo-labels]");
  const objects: ObjectInView[] = JSON.parse(dialog.dataset.objects ?? "[]");
  const rings = [...dialog.querySelectorAll("[data-object-ring]")];
  const names = [
    ...(labels?.querySelectorAll<HTMLElement>("[data-object-label]") ?? []),
  ];
  const marksOf = (object: number) => [rings[object], names[object]];
  const stars = photoStars(dialog, {
    onName: (star) => choose(ofStar(star)),
    onRenamed: () => place(),
  });
  const group = photoGroup(objects, {
    marksOf,
    stars,
    onStarsFound: () => {
      markStars();
      place();
    },
  });
  const panel = photoPanel(dialog, () => choose(-1));

  // A choice is an object, by its place in the list of objects, or after
  // them a star, numbered on from the number of objects; -1 is nothing.
  const ofStar = (star: number) => (star < 0 ? -1 : objects.length + star);
  const starOf = (choice: number) =>
    choice >= objects.length ? choice - objects.length : -1;
  const objectOf = (choice: number) =>
    choice >= 0 && choice < objects.length ? choice : -1;
  let chosen = -1;
  let hovered = -1;
  // A star the address chose that's still being found, and a count of the
  // stars asked for, so one found after another was chosen is dropped.
  let loadingStar: SkyPoint | undefined;
  let starsAskedFor = 0;

  const labeling = labelChoices(dialog);
  labeling.listen((choice, simbad, on) => {
    if (choice === "namesBelow") return place();
    rings[
      objects.findIndex((object) => object.simbad === simbad)
    ]?.toggleAttribute("data-hidden", on);
  });
  const showing = () => labels?.hasAttribute("data-showing") ?? false;
  const objectShown = (object: number) =>
    showing() || group.objects.includes(object) || object === chosen;
  const shownStars = () => {
    const star = starOf(chosen);
    return star < 0 || group.stars.includes(star)
      ? group.stars
      : [...group.stars, star];
  };
  function ringOnStage(object: number) {
    const { scale, x, y } = zoom.placement;
    const { outline } = objects[object];
    return ringAround(
      outline,
      { x: x + outline.x * scale, y: y + outline.y * scale },
      scale,
    );
  }
  const isLarge = (object: number) =>
    !canPointInside(ringOnStage(object), stage);
  // A galaxy behind is named only while it's pointed at or chosen, or while
  // its ring is too large to point at, when its name is the way to choose it.
  const named = (object: number) =>
    !objects[object].behind ||
    object === chosen ||
    object === hovered ||
    isLarge(object);

  function markStars() {
    stars?.mark(shownStars(), {
      chosen: starOf(chosen),
      hovered: starOf(hovered),
    });
  }

  const isOn = (event: PointerEvent, label?: HTMLElement) => {
    const name = label
      ?.querySelector("[data-object-name]")
      ?.getBoundingClientRect();
    return (
      name !== undefined &&
      event.clientX >= name.left &&
      event.clientX <= name.right &&
      event.clientY >= name.top &&
      event.clientY <= name.bottom
    );
  };

  /**
   * What's at a point on the stage, or -1: the first whose name is under the
   * pointer, or else a star whose ring is, or else an object whose ring is.
   * Only what shows can be found.
   */
  function at(point: { x: number; y: number }, event: PointerEvent) {
    const { scale, x, y } = zoom.placement;
    const reach = reachOf(event.pointerType);
    const onName = names.findIndex(
      (label, object) =>
        objectShown(object) && named(object) && isOn(event, label),
    );
    if (onName >= 0) return onName;
    let star = -1;
    let best = Infinity;
    for (const shown of stars ? shownStars() : []) {
      const place = stars!.placeOf(shown);
      if (isOn(event, place.label)) return ofStar(shown);
      const off =
        Math.hypot(
          x + place.x * scale - point.x,
          y + place.y * scale - point.y,
        ) - place.radius;
      if (off <= reach && off < best) [star, best] = [shown, off];
    }
    if (star >= 0) return ofStar(star);
    const outlines = objects.map((_, object) =>
      objectShown(object) ? ringOnStage(object) : undefined,
    );
    return smallestAt(outlines, [point.x, point.y], reach, stage);
  }

  function mark(choice: number, attribute: string, on: boolean) {
    const object = objectOf(choice);
    if (object >= 0)
      for (const element of marksOf(object))
        element.toggleAttribute(attribute, on);
  }

  // Only names that show take up room. Names are placed largest first, and a
  // galaxy behind is usually the smallest, so naming one doesn't move the
  // others.
  function place() {
    if (!marks) return;
    const { scale } = zoom.placement;
    const photo = { width: marks.offsetWidth, height: marks.offsetHeight };
    const starNames = (stars ? shownStars() : []).flatMap((star) => {
      const { label, simbad, x, y, radius } = stars!.placeOf(star);
      const belowFirst = labeling.isNameBelow(simbad);
      return label
        ? [
            {
              label,
              x,
              y,
              halfWidth: radius,
              halfHeight: radius,
              size: 0,
              belowFirst,
            },
          ]
        : [];
    });
    names.forEach((name, object) =>
      name.toggleAttribute("data-large", isLarge(object)),
    );
    const objectNames = objects.flatMap(({ outline, simbad }, object) =>
      objectShown(object) && named(object)
        ? [
            outlineName(
              names[object],
              outline,
              scale,
              labeling.isNameBelow(simbad),
            ),
          ]
        : [],
    );
    const all = [...objectNames, ...starNames];
    const isChosen = ({ label }: PlacedName) =>
      label.hasAttribute("data-chosen");
    placeNamesOnPhoto(
      all.filter(isChosen),
      all.filter((name) => !isChosen(name)),
      photo,
      scale,
    );
  }
  zoom.whenScaled((scale) => {
    stars?.scale(scale);
    place();
  });

  function hover(choice: number) {
    if (choice === hovered) return;
    const renaming = [hovered, choice].some(
      (it) => objectOf(it) >= 0 && objects[it].behind,
    );
    mark(hovered, "data-hovered", false);
    hovered = choice;
    mark(hovered, "data-hovered", true);
    markStars();
    stage.style.cursor = choice >= 0 ? "pointer" : "";
    if (renaming) place();
  }

  function choose(choice: number) {
    if (choice >= 0) {
      loadingStar = undefined;
      starsAskedFor++;
    }
    if (choice === chosen) return;
    mark(chosen, "data-chosen", false);
    chosen = choice;
    mark(chosen, "data-chosen", true);
    markStars();
    place();
    const object = objectOf(choice);
    labeling.offer(objects[object]);
    onChoose();
    const stillChosen = () => chosen === choice;
    if (choice < 0) panel.close();
    else if (object >= 0) panel.showObject(objects[object], stillChosen);
    else {
      const star = stars!.describe(starOf(choice));
      panel.showStar(star, stillChosen);
      star.then(({ star: { details } }) => {
        if (stillChosen()) labeling.offer({ simbad: details?.simbad });
      });
    }
  }

  // Whether a choice's ring is on the stage, so N can skip one that isn't.
  function onStage(choice: number) {
    const { scale, x, y } = zoom.placement;
    const object = objectOf(choice);
    const middle =
      object >= 0 ? objects[object].outline : stars!.placeOf(starOf(choice));
    const [left, top] = [x + middle.x * scale, y + middle.y * scale];
    return (
      left >= 0 &&
      left <= stage.clientWidth &&
      top >= 0 &&
      top <= stage.clientHeight
    );
  }

  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && event.buttons === 0)
      hover(at(pointOn(stage, event), event));
  });
  stage.addEventListener("pointerleave", () => hover(-1));
  // A keyboard chooses an object by its name, which is a button. A pointer is
  // caught by the stage, which finds what it chose itself.
  names.forEach((name, object) =>
    name.addEventListener("click", (event) => {
      if (event.detail === 0) choose(object);
    }),
  );

  return {
    /** Whether an object or a star is chosen. */
    get chosen() {
      return chosen >= 0;
    },

    /** What the photograph shows: the group, and the object or star chosen. */
    view(): View {
      const view: View = {};
      if (group.group) view.group = group.group;
      const object = objectOf(chosen);
      const star = starOf(chosen);
      if (object >= 0) view.object = objects[object].simbad;
      else if (star >= 0) view.star = stars!.skyPointOf(star);
      else if (loadingStar) view.star = loadingStar;
      return view;
    },

    /** Chooses what a tap on the stage points at, and says whether it chose or deselected anything. */
    tap(event: PointerEvent) {
      const choice = at(pointOn(stage, event), event);
      if (choice < 0 && chosen < 0) return false;
      choose(choice);
      return true;
    },

    /**
     * Shows a view's group, and chooses its object or star, or with none
     * deselects. Stars are found once the image's stars have loaded.
     */
    async showView(view: View) {
      const wanted = stars && !view.object ? view.star : undefined;
      group.show(view.group);
      markStars();
      place();
      loadingStar = wanted;
      const asked = ++starsAskedFor;
      choose(objects.findIndex((object) => object.simbad === view.object));
      if (!wanted) return;
      const [star] = await stars!.find([wanted]);
      if (asked !== starsAskedFor) return;
      loadingStar = undefined;
      if (star >= 0) choose(ofStar(star));
    },

    /**
     * Chooses the next of what's marked on the stage, or with `step` -1 the
     * one before: while a link's group shows and the labels are off, the
     * group, and otherwise every labeled object, then the group's stars.
     */
    next(step: 1 | -1) {
      const marked = showing()
        ? objects.map((_, object) => object)
        : group.objects;
      const order = [...marked, ...group.stars.map(ofStar)].filter(onStage);
      choose(stepThrough(order, chosen, step));
    },

    deselect: () => choose(-1),

    /** Labels every object, over what a link shows, or takes the labels away. */
    show(on: boolean) {
      labels?.toggleAttribute("data-showing", on);
      place();
    },

    /** Deselects and lets go of the group without telling anyone, and hands the panel over to the 3D view. */
    leave() {
      loadingStar = undefined;
      starsAskedFor++;
      mark(chosen, "data-chosen", false);
      chosen = -1;
      hover(-1);
      group.show(undefined);
      markStars();
      place();
      labeling.offer(undefined);
      panel.handOver();
    },
  };
}
