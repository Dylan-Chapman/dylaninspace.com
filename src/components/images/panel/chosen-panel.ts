/** The panel that describes a chosen star or object, beside the stage or under it, in either of the viewer's views. */
import type { ObjectInView } from "@/utils/other-objects";
import { wikipediaLink } from "@/utils/wikipedia-link";
import { DRAG_PX } from "../shared/pointer-reach";
import type { ChosenStar } from "../shared/star-description/chosen-star";
import type { Photographed } from "../shared/star-description/distance";
import {
  lookUp,
  measurementsOf,
  MEASUREMENTS,
  type Measurement,
} from "../shared/star-description/measurements";
import type { SentencePart } from "../shared/star-description/sentences";
import { planetPage } from "../shared/star-description/planets";
import { nameOf } from "../shared/star-description/names";
import { describeStar, paragraphsOf } from "../shared/star-description/summary";
import { depthAddressOf, photoAddressOf } from "../shared/viewer-address";
import { panelHeights } from "./panel-height";
import type { AboutPick } from "./pick-list";

// Letting go of the bar below this much of the summary's height closes the panel.
const CLOSE_BELOW = 0.6;

export function chosenPanel(
  about: HTMLElement,
  {
    pointOnStage,
    onClose,
    signal,
  }: {
    /** Where a pointer is on the stage, which the bar is dragged across. */
    pointOnStage: (event: PointerEvent) => { x: number; y: number };
    /** Called when the reader closes the panel, which deselects the star. */
    onClose: () => void;
    signal: AbortSignal;
  },
) {
  const part = <T extends Element = HTMLElement>(
    within: Element,
    name: string,
  ) => within.querySelector<T>(`[data-panel-${name}]`)!;
  const scroll = part(about, "scroll");
  const summary = part(about, "summary");
  const wikipedia = part(about, "wikipedia");
  const articleLink = wikipedia.querySelector("a")!;
  const tripLink = part<HTMLAnchorElement>(about, "trip");
  const handle = part(about, "handle");
  const peek = part(about, "peek");
  const picksHeader = about.querySelector<HTMLElement>("[data-picks-header]");

  const heights = () =>
    panelHeights(
      innerHeight,
      handle.offsetHeight + (picksHeader?.offsetHeight ?? 0),
      summary.offsetHeight,
      scroll.scrollHeight,
    );
  const fit = () => {
    const { expanded, collapsed, scrollable } = heights();
    about.toggleAttribute("data-long", scrollable && handle.offsetHeight > 0);
    const height = about.hasAttribute("data-more") ? expanded : collapsed;
    about.style.setProperty("--panel-height", `${height}px`);
  };
  const showDetails = (showing: boolean) => {
    if (about.hasAttribute("data-more") === showing) return;
    about.toggleAttribute("data-more", showing);
    if (!showing) scroll.scrollTop = 0;
    fit();
  };

  // A link opened in a new tab shows the star on the photograph. A plain click
  // keeps the reader in the view they're in.
  function partOfSentence({ text, at }: SentencePart) {
    if (!at) return text;
    const link = document.createElement("a");
    link.textContent = text;
    link.href = photoAddressOf({ star: at });
    link.dataset.companion = "";
    link.className =
      "text-ink underline decoration-rule underline-offset-2 hover:text-accent";
    return link;
  }

  function heading(
    kind: string | undefined,
    name: string,
    paragraphs: SentencePart[][],
    title?: string,
  ) {
    part(about, "kind").hidden = !kind;
    part(about, "kind").textContent = kind ?? "";
    part(about, "name").textContent = name;
    const text = part(about, "text");
    text.replaceChildren();
    for (const paragraph of paragraphs) {
      const p = document.createElement("p");
      p.append(...paragraph.map(partOfSentence));
      text.append(p);
    }
    wikipedia.hidden = !title;
    if (title) linkArticle(title, name);
  }

  function linkArticle(title: string, name: string) {
    const { href, label } = wikipediaLink(title, name);
    articleLink.href = href;
    part(wikipedia, "article").textContent = label;
    wikipedia.hidden = false;
  }

  // Says which of what's worth finding is described, or with nothing, that
  // it's none of them. The way back to the list stays while the reader is
  // going through it.
  function describePick(pick?: AboutPick) {
    const listed = about.closest("dialog")?.hasAttribute("data-worth-finding");
    if (pick) about.dataset.picks = "one";
    else if (listed) about.dataset.picks = "other";
    else delete about.dataset.picks;
    part(about, "pick").hidden = !pick;
    part(about, "pick").textContent = pick?.name ?? "";
    const name = part(about, "name");
    name.hidden = name.textContent === pick?.name;
    part(about, "why").hidden = !pick;
    part(about, "why").textContent = pick?.why ?? "";
    if (pick?.wikipedia) linkArticle(pick.wikipedia, name.textContent);
    const paper = part(about, "paper");
    paper.hidden = !pick?.paper;
    if (pick?.paper) {
      paper.querySelector("a")!.href = pick.paper.href;
      part(paper, "paper-by").textContent = pick.paper.by;
    }
    if (!picksHeader || !pick) return;
    picksHeader.querySelector("[data-pick-count]")!.textContent =
      `${pick.number} of ${pick.of}`;
    // Not disabled outright, since a button that has the focus would lose it
    // to the page behind the viewer.
    for (const [step, last] of [
      [-1, 1],
      [1, pick.of],
    ])
      picksHeader.querySelector(`[data-pick-step="${step}"]`)!.ariaDisabled =
        String(pick.number === last);
  }

  // Offers a trip to an object, or with nothing, takes the offer away.
  function offerTrip(object?: ObjectInView) {
    const trip = object?.trip;
    // Hiding the link while it has the focus would leave the focus outside the
    // viewer, where its keys don't work, so the viewer takes it first.
    if (!trip && document.activeElement === tripLink)
      about.closest("dialog")?.focus();
    tripLink.hidden = !trip;
    if (!trip) return;
    // The object stays chosen, so the panel stays open.
    tripLink.href = depthAddressOf({ to: trip.to, object: object.simbad });
    tripLink.textContent = `Travel to ${trip.name} in 3D`;
  }

  // Shows the sections with a link to look the star or object up, each with
  // the rows it has values for.
  function fillSources(
    links: { gaia?: string; dr4?: string; simbad?: string },
    values: Partial<Record<Measurement, string>>,
  ) {
    const dr4 = part<HTMLAnchorElement>(about, "dr4");
    if (links.dr4) dr4.href = links.dr4;
    else dr4.removeAttribute("href");
    for (const source of ["gaia", "simbad"] as const) {
      const section = about.querySelector<HTMLElement>(
        `[data-panel-source="${source}"]`,
      )!;
      section.hidden = !links[source];
      part<HTMLAnchorElement>(section, "look-up").href = links[source] ?? "";
      for (const [name] of MEASUREMENTS[source]) {
        const row = section.querySelector<HTMLElement>(
          `[data-panel-measurement="${name}"]`,
        )!;
        row.hidden = values[name] === undefined;
        part(row, "value").textContent = values[name] ?? "";
      }
    }
  }

  function describe(star: ChosenStar, photographed: Photographed) {
    const description = describeStar(star, photographed);
    const { kind, companions, certainty } = description;
    const name = nameOf(star.details);
    offerTrip();
    heading(
      kind,
      name ?? (certainty ? "This star" : "This object"),
      paragraphsOf(description),
      star.details?.wikipedia,
    );
    part(about, "deselect").ariaLabel = name
      ? `Deselect ${name}`
      : certainty
        ? "Deselect the star"
        : "Deselect the object";
    part(about, "distance").hidden = !certainty;
    part(about, "certainty").textContent = certainty ?? "";
    part(about, "companions").hidden = !companions;
    const { planets, possiblePlanets } = star.details ?? {};
    part(about, "planets").hidden = !planets && !possiblePlanets;
    part(about, "nasa-planets").hidden = !planets && !possiblePlanets?.dips;
    part<HTMLAnchorElement>(about, "planet-link").href = planetPage(
      planets?.[0].name,
    );
    part(about, "gaia-planets").hidden = !possiblePlanets?.wobble;
    part(about, "quasar").hidden = true;
    fillSources(
      (star.details && lookUp(star.details)) ?? {},
      measurementsOf(star),
    );
  }

  // An object's distance comes from SIMBAD, so the section about the stars'
  // distances is left out.
  function describeObject(object: ObjectInView) {
    heading(
      object.kind,
      object.name,
      object.text ? [[{ text: object.text }]] : [],
      object.wikipedia,
    );
    part(about, "deselect").ariaLabel = `Deselect ${object.name}`;
    part(about, "distance").hidden = true;
    part(about, "companions").hidden = true;
    part(about, "planets").hidden = true;
    part(about, "quasar").hidden = !object.quasar;
    // Not offered on the trip to the object itself.
    const tripTo = about.closest("dialog")?.dataset.tripTo;
    offerTrip(object.trip?.to === tripTo ? undefined : object);
    fillSources({ simbad: object.href }, object.details);
  }

  let drag:
    | {
        pointer: number;
        startY: number;
        lastY: number;
        from: number;
        rising: boolean;
        moved: boolean;
      }
    | undefined;
  const startDrag = (event: PointerEvent) => {
    if (
      drag ||
      event.button !== 0 ||
      (event.target as Element).closest("a, button")
    )
      return;
    const target = event.currentTarget as HTMLElement;
    if (
      target === summary &&
      (event.pointerType === "mouse" ||
        about.hasAttribute("data-more") ||
        about.hasAttribute("data-long"))
    )
      return;
    target.setPointerCapture(event.pointerId);
    const { y } = pointOnStage(event);
    drag = {
      pointer: event.pointerId,
      startY: y,
      lastY: y,
      from: scroll.offsetHeight,
      rising: false,
      moved: false,
    };
    about.setAttribute("data-dragging", "");
  };
  const moveDrag = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const { y } = pointOnStage(event);
    if (Math.abs(y - drag.startY) >= DRAG_PX) drag.moved = true;
    if (y !== drag.lastY) drag.rising = y < drag.lastY;
    drag.lastY = y;
    const height = drag.from + drag.startY - y;
    about.style.setProperty(
      "--panel-height",
      `${Math.min(Math.max(height, 0), heights().expanded)}px`,
    );
  };
  const endDrag = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const { moved, rising } = drag;
    drag = undefined;
    about.removeAttribute("data-dragging");
    if (event.type === "pointercancel") return fit();
    if (!moved) {
      if (event.currentTarget !== summary)
        showDetails(!about.hasAttribute("data-more"));
      return fit();
    }
    if (!rising && scroll.offsetHeight < heights().collapsed * CLOSE_BELOW)
      return onClose();
    showDetails(rising);
    fit();
  };
  for (const grip of [handle, summary, peek]) {
    grip.addEventListener("pointerdown", startDrag, { signal });
    grip.addEventListener("pointermove", moveDrag, { signal });
    grip.addEventListener("pointerup", endDrag, { signal });
    grip.addEventListener("pointercancel", endDrag, { signal });
  }
  // A long summary already fills the panel, so scrolling leads straight
  // into the details without a second gesture.
  scroll.addEventListener(
    "scroll",
    () => {
      if (scroll.scrollTop > 0 && about.hasAttribute("data-long"))
        showDetails(true);
    },
    { signal },
  );
  // A keyboard or screen reader reaching the details shows them.
  about.addEventListener(
    "focusin",
    (event) => {
      if (part(about, "details").contains(event.target as Node))
        showDetails(true);
    },
    { signal },
  );
  part(about, "deselect").addEventListener("click", onClose, { signal });
  addEventListener("resize", fit, { signal });

  // A panel already open was left by a view that this one goes on from, so it
  // stays scrolled to where the reader is.
  let leftOpen = about.hasAttribute("data-open");

  const open = () => {
    if (!leftOpen) scroll.scrollTop = 0;
    leftOpen = false;
    about.removeAttribute("data-loading");
    fit();
    about.setAttribute("data-open", "");
  };

  return {
    showDetails,

    /**
     * Fades the panel while it waits for another star's details, rather than
     * hiding it, so the stage doesn't change size and the panel keeps its height.
     */
    wait() {
      if (leftOpen) return;
      about.setAttribute("data-loading", "");
      scroll.scrollTop = 0;
    },

    /** Describes a star, saying how far it is from the photographed object, and opens the panel. */
    show(star: ChosenStar, photographed: Photographed, pick?: AboutPick) {
      describe(star, photographed);
      describePick(pick);
      open();
    },

    /** Describes another object in the photograph and opens the panel. */
    showObject(object: ObjectInView, pick?: AboutPick) {
      describeObject(object);
      describePick(pick);
      open();
    },

    /** Lists what's worth finding in the photograph and opens the panel. */
    showPicks() {
      about.dataset.picks = "list";
      part(about, "deselect").ariaLabel = "Close the list";
      showDetails(false);
      open();
    },

    /** Closes the panel, so the next star starts at its summary. */
    close() {
      // Hiding the panel while focus is in it would leave the focus outside
      // the viewer, where its keys don't work, so the viewer takes it back.
      if (about.contains(document.activeElement))
        about.closest("dialog")?.focus();
      about.removeAttribute("data-open");
      showDetails(false);
    },
  };
}
