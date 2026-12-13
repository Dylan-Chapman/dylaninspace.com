/** The labels on the viewer's photograph, and choosing a labeled object to read about it in the panel. */
import { halfHeightOf } from "@/utils/object-labels";
import type { ObjectInView } from "@/utils/other-objects";
import { isInside } from "../depth/outline";
import { placeObjectNames } from "../place-object-names";
import { hidingGalaxies } from "../panel/hiding-galaxies";
import { pointOn } from "../point-on";
import type { PhotoZoom } from "./photo-zoom";
import { partsOf } from "./viewer-parts";

// How near a pointer has to come to an outline to find it, and how narrow an
// outline can be and still be found as if it were wider, in pixels of the
// screen, as in the 3D view.
const REACH = 6;
const NARROWEST = 8;

/**
 * Places the names of the labels over a photograph `photo` pixels in size,
 * shown `scale` times that size, so none covers another. Those listed in
 * `first` get the best places; then the largest objects do.
 */
export function placeLabels(
  labels: HTMLElement,
  objects: ObjectInView[],
  photo: { width: number; height: number },
  scale: number,
  { only, first = [] }: { only?: number[]; first?: number[] } = {},
) {
  const names = labels.querySelectorAll<HTMLElement>("[data-object-label]");
  const size = ({ rx, ry }: ObjectInView["outline"]) => rx * ry;
  const order = (only ?? objects.map((_, object) => object)).toSorted(
    (a, b) =>
      Number(first.includes(b)) - Number(first.includes(a)) ||
      size(objects[b].outline) - size(objects[a].outline),
  );
  const { width, height } = photo;
  const places = placeObjectNames(
    order.map((object) => {
      const { x, y, rx, ry, rotation } = objects[object].outline;
      return {
        label: names[object],
        x: x * scale,
        y: y * scale,
        halfHeight: halfHeightOf(rx, ry, (rotation * Math.PI) / 180) * scale,
      };
    }),
    { width: width * scale, height: height * scale },
  );
  places.forEach(({ x, y }, i) => {
    const { style } = names[order[i]];
    style.left = `${(x / scale / width) * 100}%`;
    style.top = `${(y / scale / height) * 100}%`;
  });
}

export function photoLabels(
  dialog: HTMLDialogElement,
  zoom: PhotoZoom,
  /** Called when the reader chooses an object, or with -1 deselects it. */
  onChoose: (object: ObjectInView | undefined) => void,
) {
  const part = partsOf(dialog);
  const stage = part("stage");
  const labels = dialog.querySelector<HTMLElement>("[data-photo-labels]");
  const objects: ObjectInView[] = JSON.parse(dialog.dataset.objects ?? "[]");
  const rings = [...dialog.querySelectorAll("[data-object-ring]")];
  const names = [
    ...(labels?.querySelectorAll<HTMLElement>("[data-object-label]") ?? []),
  ];
  const marksOf = (object: number) => [rings[object], names[object]];
  let chosen = -1;
  let hovered = -1;
  const hiding = hidingGalaxies(dialog);
  hiding.listen((simbad, hidden) =>
    rings[
      objects.findIndex((object) => object.simbad === simbad)
    ]?.toggleAttribute("data-hidden", hidden),
  );
  let panel: Promise<PanelControls> | undefined;

  const showing = () => labels?.hasAttribute("data-showing") ?? false;
  // A galaxy behind is named only while it's pointed at or chosen.
  const named = (object: number) =>
    !objects[object].behind || object === chosen || object === hovered;

  /** The object labeled at a point on the stage, or -1. Only a label that shows can be found. */
  function at(point: { x: number; y: number }, client: PointerEvent) {
    const { scale, x, y } = zoom.placement;
    const onPhoto = [(point.x - x) / scale, (point.y - y) / scale];
    const reach = REACH / scale;
    const narrowest = NARROWEST / 2 / scale;
    let found = -1;
    let smallest = Infinity;
    objects.forEach(({ outline }, object) => {
      if (!showing() && object !== chosen) return;
      const name = names[object]
        .querySelector("[data-object-name]")!
        .getBoundingClientRect();
      const onName =
        named(object) &&
        client.clientX >= name.left &&
        client.clientX <= name.right &&
        client.clientY >= name.top &&
        client.clientY <= name.bottom;
      const ellipse = {
        ...outline,
        rx: Math.max(narrowest, outline.rx),
        ry: Math.max(narrowest, outline.ry),
        rotation: (outline.rotation * Math.PI) / 180,
      };
      const area = onName ? 0 : ellipse.rx * ellipse.ry;
      if ((onName || isInside(ellipse, onPhoto, reach)) && area < smallest)
        [found, smallest] = [object, area];
    });
    return found;
  }

  function mark(object: number, attribute: string, on: boolean) {
    if (object >= 0)
      for (const element of marksOf(object))
        element.toggleAttribute(attribute, on);
  }

  // Only names that show take up room. A galaxy behind is the smallest of
  // them, so naming one as it's pointed at doesn't move the others.
  function place() {
    if (!labels) return;
    const first = chosen >= 0 ? [chosen] : [];
    const shown = objects.flatMap((_, object) =>
      (showing() || object === chosen) && named(object) ? [object] : [],
    );
    const photo = { width: labels.offsetWidth, height: labels.offsetHeight };
    placeLabels(labels, objects, photo, zoom.placement.scale, {
      only: shown,
      first,
    });
  }
  zoom.whenScaled(place);

  function hover(object: number) {
    if (object === hovered) return;
    const renaming = [hovered, object].some(
      (it) => it >= 0 && objects[it].behind,
    );
    mark(hovered, "data-hovered", false);
    hovered = object;
    mark(hovered, "data-hovered", true);
    stage.style.cursor = object >= 0 ? "pointer" : "";
    if (renaming) place();
  }

  // The panel is shared with the 3D view, which sets up its own while it's
  // shown, so this one is set up only when an object is chosen here, and
  // taken down when the 3D view opens.
  let panelStop: AbortController | undefined;
  function panelFor() {
    panelStop ??= new AbortController();
    const signal = panelStop.signal;
    panel ??= import("../panel/chosen-panel").then(({ chosenPanel }) =>
      chosenPanel(part("star-about"), {
        pointOnStage: (event) => pointOn(stage, event),
        onClose: () => choose(-1),
        signal,
      }),
    );
    return panel;
  }

  function choose(object: number) {
    if (object === chosen) return;
    mark(chosen, "data-chosen", false);
    chosen = object;
    mark(chosen, "data-chosen", true);
    place();
    hiding.offer(objects[object]);
    onChoose(objects[object]);
    if (object >= 0)
      panelFor().then(
        (it) => chosen === object && it.showObject(objects[object]),
      );
    else panel?.then((it) => it.close());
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
    get chosen() {
      return objects[chosen];
    },

    /** Chooses what a tap on the stage points at, and says whether it chose or deselected anything. */
    tap(event: PointerEvent) {
      const object = at(pointOn(stage, event), event);
      if (object < 0 && chosen < 0) return false;
      choose(object);
      return true;
    },

    /** Chooses an object by its name in SIMBAD, or with no name deselects it. */
    chooseNamed(simbad?: string) {
      choose(objects.findIndex((object) => object.simbad === simbad));
    },

    deselect: () => choose(-1),

    show(on: boolean) {
      labels?.toggleAttribute("data-showing", on);
      place();
    },

    /** Deselects without telling anyone, and hands the panel over to the 3D view. */
    leave() {
      mark(chosen, "data-chosen", false);
      chosen = -1;
      hover(-1);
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
