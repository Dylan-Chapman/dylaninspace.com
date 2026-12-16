/** The labels on the viewer's photograph, and choosing a labeled object or a shown star to read about it in the panel. */
import { halfHeightOf, ringRadius } from "@/utils/object-labels";
import type { ObjectInView } from "@/utils/other-objects";
import type { View } from "../depth/depth-view";
import { ringAround, smallestAt } from "../depth/outline";
import { groupHas, type Group, type SkyPoint } from "../group";
import { placeObjectNames, type ShownName } from "../place-object-names";
import { hidingGalaxies } from "../panel/hiding-galaxies";
import { pointOn } from "../point-on";
import { reachOf } from "../pointer-reach";
import { photoStars } from "./photo-stars";
import type { PhotoZoom } from "./photo-zoom";
import { partsOf } from "./viewer-parts";

/** A name on the photograph, by where its ring is: its middle in pixels of the photograph, and how far it reaches above and below that in pixels of the screen. */
type PlacedName = ShownName & { size: number };

const outlineName = (
  label: HTMLElement,
  { x, y, rx, ry, rotation }: ObjectInView["outline"],
  scale: number,
): PlacedName => ({
  label,
  x,
  y,
  halfHeight: halfHeightOf(
    ringRadius(rx * scale),
    ringRadius(ry * scale),
    (rotation * Math.PI) / 180,
  ),
  size: rx * ry,
});

/**
 * Places names over a photograph `photo` pixels in size, shown `scale`
 * times that size, so none covers another. The `first` ones get the best
 * places, and then the largest objects do.
 */
function placeNamesOnPhoto(
  first: PlacedName[],
  rest: PlacedName[],
  photo: { width: number; height: number },
  scale: number,
) {
  const shown = [...first, ...rest.toSorted((a, b) => b.size - a.size)];
  const { width, height } = photo;
  const places = placeObjectNames(
    shown.map((name) => ({ ...name, x: name.x * scale, y: name.y * scale })),
    { width: width * scale, height: height * scale },
  );
  places.forEach(({ x, y }, i) => {
    const { style } = shown[i].label;
    style.left = `${(x / scale / width) * 100}%`;
    style.top = `${(y / scale / height) * 100}%`;
  });
}

/** Places the names of the labels over a photograph `photo` pixels in size, shown `scale` times that size, so none covers another. */
export function placeLabels(
  labels: HTMLElement,
  objects: ObjectInView[],
  photo: { width: number; height: number },
  scale: number,
) {
  const names = labels.querySelectorAll<HTMLElement>("[data-object-label]");
  placeNamesOnPhoto(
    [],
    objects.map(({ outline }, object) =>
      outlineName(names[object], outline, scale),
    ),
    photo,
    scale,
  );
}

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

  // A choice is an object, by its place in the list of objects, or after
  // them a star, numbered on from the number of objects; -1 is nothing.
  const ofStar = (star: number) => (star < 0 ? -1 : objects.length + star);
  const starOf = (choice: number) =>
    choice >= objects.length ? choice - objects.length : -1;
  const objectOf = (choice: number) =>
    choice >= 0 && choice < objects.length ? choice : -1;
  let chosen = -1;
  let hovered = -1;
  // What a link from the text shows together, the objects and stars in it,
  // and a star the address chose that's still loading.
  let group: Group | undefined;
  let groupObjects: number[] = [];
  let groupStars: number[] = [];
  let loadingStar: SkyPoint | undefined;
  let showingView = 0;

  const hiding = hidingGalaxies(dialog);
  hiding.listen((simbad, hidden) =>
    rings[
      objects.findIndex((object) => object.simbad === simbad)
    ]?.toggleAttribute("data-hidden", hidden),
  );
  let panel: Promise<PanelControls> | undefined;

  const showing = () => labels?.hasAttribute("data-showing") ?? false;
  const objectShown = (object: number) =>
    showing() || groupObjects.includes(object) || object === chosen;
  const shownStars = () => {
    const star = starOf(chosen);
    return star < 0 || groupStars.includes(star)
      ? groupStars
      : [...groupStars, star];
  };
  // A galaxy behind is named only while it's pointed at or chosen.
  const named = (object: number) =>
    !objects[object].behind || object === chosen || object === hovered;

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
    const outlines = objects.map(({ outline }, object) =>
      objectShown(object)
        ? ringAround(
            outline,
            { x: x + outline.x * scale, y: y + outline.y * scale },
            scale,
          )
        : undefined,
    );
    return smallestAt(outlines, [point.x, point.y], reach);
  }

  function mark(choice: number, attribute: string, on: boolean) {
    const object = objectOf(choice);
    if (object >= 0)
      for (const element of marksOf(object))
        element.toggleAttribute(attribute, on);
  }

  // Only names that show take up room. A galaxy behind is the smallest of
  // them, so naming one as it's pointed at doesn't move the others.
  function place() {
    if (!marks) return;
    const { scale } = zoom.placement;
    const photo = { width: marks.offsetWidth, height: marks.offsetHeight };
    const starNames = (stars ? shownStars() : []).flatMap((star) => {
      const { label, x, y, radius } = stars!.placeOf(star);
      return label ? [{ label, x, y, halfHeight: radius, size: 0 }] : [];
    });
    const objectNames = objects.flatMap(({ outline }, object) =>
      objectShown(object) && named(object)
        ? [outlineName(names[object], outline, scale)]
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

  // The panel is shared with the 3D view, which sets up its own while it's
  // shown, so this one is set up only when something is chosen here, and
  // taken down when the 3D view opens.
  let panelStop: AbortController | undefined;
  function panelFor() {
    panelStop ??= new AbortController();
    const signal = panelStop.signal;
    panel ??= import("../panel/chosen-panel").then(({ chosenPanel }) =>
      chosenPanel(part("chosen-panel"), {
        pointOnStage: (event) => pointOn(stage, event),
        onClose: () => choose(-1),
        signal,
      }),
    );
    return panel;
  }

  function choose(choice: number) {
    if (choice === chosen) return;
    mark(chosen, "data-chosen", false);
    chosen = choice;
    mark(chosen, "data-chosen", true);
    markStars();
    place();
    const object = objectOf(choice);
    hiding.offer(objects[object]);
    onChoose();
    if (choice < 0) {
      panel?.then((it) => it.close());
      return;
    }
    if (object >= 0) {
      panelFor().then(
        (it) => chosen === choice && it.showObject(objects[object]),
      );
      return;
    }
    // The panel waits for the star's details, so its text doesn't change
    // while the reader is reading it.
    const ready = panelFor();
    ready.then((it) => chosen === choice && it.wait());
    Promise.all([ready, stars!.describe(starOf(choice))]).then(
      ([it, { star, photographed }]) => {
        if (chosen === choice) it.show(star, photographed);
      },
    );
  }

  function showGroup(shown: Group | undefined) {
    group = shown;
    groupObjects = objects.flatMap((object, i) =>
      groupHas(group, object) ? [i] : [],
    );
    rings.forEach((ring, object) =>
      marksOf(object).forEach((element) =>
        element.toggleAttribute("data-grouped", groupObjects.includes(object)),
      ),
    );
    groupStars = [];
    markStars();
    place();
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
      if (group) view.group = group;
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
      const showingThis = ++showingView;
      const wantedStar = view.object ? undefined : view.star;
      loadingStar = stars && wantedStar;
      showGroup(view.group);
      choose(objects.findIndex((object) => object.simbad === view.object));
      const points = view.group?.stars ?? [];
      if (!stars || (points.length === 0 && !wantedStar)) return;
      const found = await stars.find(points);
      const [star] = await stars.find(wantedStar ? [wantedStar] : []);
      if (showingThis !== showingView) return;
      loadingStar = undefined;
      groupStars = found.filter((it) => it >= 0);
      markStars();
      place();
      if (star >= 0) choose(ofStar(star));
    },

    /**
     * Chooses the next of what shows on the stage, in the entry's order and
     * then the stars, or with `step` -1 the one before. Past the last one
     * it deselects, so the next step starts again.
     */
    next(step: 1 | -1) {
      const order = [
        ...objects.flatMap((_, object) =>
          showing() || groupObjects.includes(object) ? [object] : [],
        ),
        ...groupStars.map(ofStar),
      ].filter(onStage);
      const from = order.indexOf(chosen);
      const start = from >= 0 ? from + step : step > 0 ? 0 : order.length - 1;
      choose(order[start] ?? -1);
    },

    deselect: () => choose(-1),

    /** Labels every object, which takes in what a group would show, or takes the labels away. */
    show(on: boolean) {
      labels?.toggleAttribute("data-showing", on);
      if (on && group) showGroup(undefined);
      else place();
    },

    /** Deselects and lets go of the group without telling anyone, and hands the panel over to the 3D view. */
    leave() {
      showingView++;
      loadingStar = undefined;
      mark(chosen, "data-chosen", false);
      chosen = -1;
      hover(-1);
      showGroup(undefined);
      hiding.offer(undefined);
      panel?.then((it) => it.close());
      panelStop?.abort();
      panelStop = undefined;
      panel = undefined;
    },
  };
}

type PanelControls = ReturnType<
  typeof import("../panel/chosen-panel").chosenPanel
>;
