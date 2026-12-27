/** Opens the 3D view on the stage and connects its parts. */
import config from "@/config.mjs";
import type { ObjectInView } from "@/utils/other-objects";
import type { PhotoFile } from "@/utils/photo-files";
import { pixelToSky, skyToPixel } from "@/utils/stars";
import type { DepthData } from "../shared/depth-data";
import type { ThingToFind } from "../shared/pick";
import { pickList } from "../shared/pick-list";
import type { View } from "../shared/view";
import { offersTrip } from "../shared/offers-trip";
import { pointOn } from "../shared/point-on";
import type { Shot } from "./arrival";
import { distanceScale } from "./distance-scale";
import { choicesOf } from "./choices";
import { chooseTrip, type Distances } from "./choose-trip";
import { objectFinder } from "./find-object";
import { flightBetween, spotBeforeObject, spotBeforeStars } from "./flight";
import { starFinder } from "./find-star";
import { stageGestures, type Pressed } from "./gestures";
import { goingOnFrom, type Keeping } from "./going-on";
import { viewKeys } from "./keys";
import type { LoadedDepth } from "./load-depth";
import { createMotion, type Moment } from "./motion";
import { isAimedAt } from "./object-trip";
import { projectionFor, type Spot } from "./projection";
import { starDetailsFrom } from "../shared/star-details";
import { createSteering } from "./steering";
import { stageOnCanvas } from "./stage-on-canvas";
import { starMarks } from "./star-marks";
import { NEAR_EARTH, travelFor, whereStarsEnd } from "./travel";
import { tripDrawing } from "./trip-drawing";
import { tripView } from "./trip-view";
import { viewShots } from "./view-shots";
import { chosenPanel } from "../panel/chosen-panel";
import { objectsIn, stepThrough, type Group } from "../shared/group";
import {
  starAt,
  type ChosenStar,
} from "../shared/star-description/chosen-star";
import { starTag, stellarRange } from "../shared/star-description/summary";
import { labelChoices } from "../panel/label-choices";
import { pickButtons } from "../panel/pick-buttons";

export interface Scene extends DepthData {
  /**
   * The photograph's files and the starless one's, each going from its
   * smallest copy to its full size.
   */
  photograph: PhotoFile[];
  starless: PhotoFile[];
  width: number;
  height: number;
  /** The other objects the entry lists in the photograph, which the reader can choose as they choose stars, then the places it outlines as worth finding. */
  others?: ObjectInView[];
  /** What the entry lists as worth finding. */
  picks?: ThingToFind[];
  /** With the photograph set for several objects, the nearest and farthest of their distances. */
  between?: [number, number];
}

/** The parts of the viewer the 3D view fills. Each part's script finds what it needs inside it. */
export interface Controls {
  /** What the view fills, and where the reader's scrolling and dragging land. */
  stage: HTMLElement;
  /** The slider that sets how far from Earth the reader is. */
  slider: HTMLInputElement;
  /** The scale of distance from Earth under the stage, which the slider sits on. */
  scale: HTMLElement;
  /** The line saying how far from Earth the reader is. */
  distance: HTMLElement;
  /** The marks over the stage for a chosen star or object. */
  marks: HTMLElement;
  /** The panel that describes a chosen star or object. */
  about: HTMLElement;
  /** Where a chosen star probably is, along the scale. */
  range: HTMLElement;
}

// How long the reader has to stop moving, in milliseconds, before the view
// reports where they are, well before the glide itself finishes.
const REST_MS = 300;

/** What a view leaves for the next, when the photograph is set at another distance. */
export interface Departure {
  /** What it showed last, or nothing on the trip in from the ground. */
  shot?: Shot;
  moment: Moment;
  pressed: Pressed;
  /** The point of the stage the reader was traveling toward, if any. */
  aim?: { x: number; y: number };
  /** How far from Earth the reader was, in light-years, and where the slider's thumb was. */
  lightYears: number;
  thumb: number;
}

/**
 * Opens the 3D view of a scene on the stage, drawing what `loaded` holds, and
 * returns how to change the view and how to close it again. It opens at
 * Earth, or at `opening` if there is one. After another view's `departure`,
 * it moves there from what that view showed, or goes on from there,
 * `keeping` the photograph's size or the reader's distance from Earth.
 * Whenever the reader stops moving or chooses a star or an object, `onRest`
 * is called with what they're looking at.
 */
export function openDepthView(
  scene: Scene,
  loaded: LoadedDepth,
  controls: Controls,
  {
    opening,
    departure,
    keeping,
    distances,
    onRest,
  }: {
    opening?: View;
    departure?: Departure;
    keeping?: Keeping;
    distances?: Distances;
    onRest?: (view: View) => void;
  } = {},
) {
  const { stage } = controls;
  const viewer = stage.closest("dialog")!;
  const { canvas, tripCanvas, renderer, stars, vertices, sky } = loaded;
  // The canvases reach past the stage to the viewer's edges, so the view
  // shows through the see-through bars and panel around it. Everything that
  // places the view measures the stage alone.
  const { measured: area, measure } = stageOnCanvas(stage, viewer, [
    canvas,
    tripCanvas,
  ]);

  const solve = scene.plateSolve;
  const nebula = scene.distance;
  const { starDistances } = loaded;
  const typicalStarDistance = starDistances[stars.count >> 1] ?? nebula;
  const trip = sky && scene.sky && offersTrip() ? sky : undefined;
  const travel = travelFor(
    nebula,
    whereStarsEnd(starDistances),
    trip !== undefined,
  );
  const projection = projectionFor(scene, area, travel);
  const tripDrawn = trip && tripDrawing(tripCanvas, trip);

  const stop = new AbortController();
  const signal = stop.signal;
  const detailsOf = starDetailsFrom(scene.details);
  const others = scene.others ?? [];
  // The chosen star or object, as `choices` numbers them, or -1.
  let chosen = -1;
  let range: ChosenStar | undefined;
  // What a link from the text shows together, the objects and the stars in
  // it, and whether every object is labeled over it.
  let group: Group | undefined;
  let groupObjects: number[] = [];
  let groupStars: number[] = [];
  let labeled = false;
  // Whether the reader is going through what's worth finding, the pick
  // pointed at in the list, and what stops the panel's buttons for it.
  let findingWorth = false;
  let pointedPick = -1;
  let stopButtons: AbortController | undefined;
  // Follows which object the reader is headed to, once the view has opened.
  let trips: ReturnType<typeof chooseTrip> | undefined;

  // The photographed object's own trip shows the whole photograph as it is.
  const headed = distances?.current.to ? distances.current.outline : undefined;
  const motion = createMotion(
    { along: 0, x: scene.width / 2, y: scene.height / 2 },
    {
      travel,
      projection,
      onMove() {
        // Stars and objects are chosen past Earth, so heading back onto the
        // trip in from the ground lets go of the choice.
        if (motion.wanted.along < 0) {
          if (findingWorth) stopFinding();
          else if (chosen >= 0) choose(-1);
        }
        if (motion.wanted.along <= 0) steering.straighten();
        scale.goingTo(motion.headingTo);
        trips?.onMove();
        report();
      },
      onFrame(elapsed) {
        const fading = draw(elapsed);
        trips?.afterFrame();
        gestures.afterFrame();
        return fading;
      },
    },
  );
  // The keys and the slider head for one object of a trip to several, since
  // up close there may be nothing to see midway between them.
  const targets = () => {
    const outline = others[choices.objectOf(chosen)]?.outline;
    return outline ? [outline] : headed ? distances!.current.each : [];
  };
  const steering = createSteering(motion, {
    targets,
    targetAt(at) {
      const pixel = projection.onPhotograph(
        motion.wanted,
        projection.fromMiddle(at),
      );
      const scale = projection.photoPixelsPerPixel(motion.wanted.along);
      return targets().find((outline) => isAimedAt(outline, pixel, scale));
    },
  });
  const scale = distanceScale(controls, nebula, travel, {
    galaxy: scene.galaxy ?? false,
    onSlide: (along) => {
      thumbGap = 0;
      steering.glideTo(along);
    },
    signal,
  });
  const finder = starFinder({
    stars,
    vertices,
    solve,
    projection,
    stage: area,
    screenPixel: () => window.devicePixelRatio,
    shown: motion.shown,
  });
  const objects = objectFinder({
    objects: others,
    projection,
    stage: area,
    shown: motion.shown,
    offersPlace: (object) => groupObjects.includes(object),
  });
  const choices = choicesOf(finder, objects);
  const listed = scene.picks ?? [];
  const offered = listed.flatMap((pick, i) => (pick.photographOnly ? [] : [i]));
  const offeredPicks = offered.map((i) => listed[i]);
  const pickChoices = offeredPicks.map((pick) =>
    [
      ...pick.objects.map(objects.named),
      ...pick.stars.map((star) => choices.ofStar(finder.on(star))),
    ].filter((choice) => choice >= 0),
  );
  const picks = pickList(offeredPicks, (pick) => pickChoices[pick] ?? []);
  const labeling = labelChoices(controls.about.closest("dialog")!);
  labeling.listen(() => motion.redraw(), signal);
  // Stars' main names in SIMBAD, once their details arrive, so a star's name
  // can go below its ring when labels.json says so.
  const simbadOfStar = new Map<number, string>();
  const marks = starMarks(controls.marks, {
    stars,
    projection,
    stage: area,
    noticeableReach: finder.noticeableReach,
    objects,
    objectNames: others.map((object) => object.name),
    isPlace: (object) => Boolean(others[object].place),
    isHidden: (object) => labeling.isHidden(others[object].simbad),
    objectNameBelow: (object) => labeling.isNameBelow(others[object].simbad),
    starNameBelow: (star) => labeling.isNameBelow(simbadOfStar.get(star)),
    choices,
  });
  const photographed = {
    distance: nebula,
    between: scene.between,
    name: scene.name,
    galaxy: scene.galaxy ?? false,
  };
  const panel = chosenPanel(controls.about, {
    pointOnStage: (event) => pointOn(stage, event),
    onClose: () => (findingWorth ? stopFinding() : choose(-1)),
    signal,
  });

  // Imported only in the dev server, so readers don't download it.
  let lookUp: ((event: PointerEvent) => boolean) | undefined;
  if (import.meta.env.DEV)
    void import("../shared/sky-lookup").then(({ skyLookup }) => {
      const photoPixelAt = (point: { x: number; y: number }) =>
        projection.onPhotograph(motion.shown, projection.fromMiddle(point));
      lookUp = skyLookup(stage, photoPixelAt, signal).tap;
    });

  const gestures = stageGestures(stage, {
    motion,
    travel,
    projection,
    finder: choices,
    choose,
    prefetch: (choice) => {
      const star = choices.starOf(choice);
      if (star >= 0) detailsOf(star);
    },
    onTravel: (next) => {
      steering.steer(next);
      panel.showDetails(false);
    },
    tripPairAt: ({ x, y }) => tripDrawn?.pairAt([x, y]),
    nameAt: marks.namedAt,
    lookUp: (event) => lookUp?.(event) ?? false,
    onPoint: () => trips?.point(),
    onMouseMove: steering.mouseMoved,
    pressed: departure?.pressed,
    signal,
  });
  viewKeys(viewer, controls.slider, area, {
    motion,
    travel,
    projection,
    deselect() {
      if (!findingWorth && chosen < 0) return false;
      if (!findingWorth) choose(-1);
      else if (chosen >= 0) seeAll();
      else stopFinding();
      return true;
    },
    next(step) {
      if (findingWorth) {
        const all = pickChoices.map((_, pick) => pick);
        const pick = stepThrough(all, picks.pickOf(chosen), step);
        return pick < 0 ? seeAll() : goToPick(pick);
      }
      const inGroup = () => [
        ...groupObjects.filter(objects.onStage),
        ...groupStars.filter(finder.onStage).map(choices.ofStar),
      ];
      choose(
        group && !labeled
          ? stepThrough(inGroup(), chosen, step)
          : choices.next(chosen, step),
      );
    },
    steering,
    signal,
  });

  let lastShot: Shot | undefined;
  // How far the slider's thumb was from its place when the view opened, and
  // whether the names and rings, placed for where the view is going, hide
  // until it's there.
  let thumbGap = 0;
  let marksWait = false;
  const shots = viewShots(departure?.shot, {
    projection,
    typicalStarDistance,
    headed,
    onArriving(left) {
      scale.trailBy(thumbGap * left);
      controls.marks.style.opacity = marksWait && left > 0 ? "0" : "";
    },
  });

  // Draws the view, fading by as much as `elapsed` milliseconds allow, and
  // says whether it has further to change on its own.
  function draw(elapsed = 0) {
    if (!canvas.width || !canvas.height) return false;
    const { eye, aim } = projection.camera(motion.shown);
    const along = motion.shown.along;
    const onTrip = tripFrame(along);
    const { shot, changing } = shots.next(motion.shown, elapsed);
    lastShot = onTrip ? undefined : shot;
    renderer.draw({
      ...shot,
      tanHalf: projection.halfHeightOfView(),
      pixelsPerPixel: projection.canvasPixelsPerPhotoPixel(),
      chosen: choices.starOf(chosen),
      screen: onTrip?.photoOnStage,
      stage: area,
    });
    viewer.toggleAttribute("data-on-trip", onTrip !== undefined);
    stage.toggleAttribute("data-zoomed", projection.canMoveSideways(along));
    if (onTrip && trip) {
      tripDrawn?.draw(onTrip, area, gestures.highlighted);
      scale.showOnGround(
        config.place,
        `facing ${trip.facing} on ${trip.month} evenings`,
      );
    } else {
      tripDrawn?.clear();
      scale.showDistance(shot.eye[2]);
    }
    marks.show({ eye, aim, along }, chosen, gestures.hovered, range);
    return changing;
  }

  // Where the trip in from the ground is at a point along the way, or
  // nothing past it.
  function tripFrame(along: number) {
    if (!trip || along >= 0) return undefined;
    return tripView(
      {
        photo: trip.photo,
        width: scene.width,
        height: scene.height,
        top: trip.top,
        landmark: trip.landmark,
        panel: trip.panel,
        fromEarth: 1 / projection.photoPixelsPerPixel(0),
      },
      area,
    )(travel.tripAt(along));
  }

  function showRange(next: ChosenStar | undefined) {
    range = next;
    scale.showRange(range);
  }

  // Chooses a star or an object, or with -1 deselects it. The panel waits
  // for a star's details, so its text doesn't change while the reader is
  // reading it. With `panelStays`, deselecting leaves the panel open.
  function choose(choice: number, panelStays = false) {
    // A star or object is chosen at Earth, past the trip in from the ground.
    if (choice >= 0 && motion.wanted.along < 0) {
      motion.position(0, motion.wanted.x, motion.wanted.y);
    }
    chosen = choice;
    motion.keepOnStage(choice < 0 ? undefined : placeOf(choice));
    marks.choose(choice);
    highlightPick();
    const object = choices.objectOf(choice);
    if (object >= 0) steering.objectChosen();
    else steering.noObjectChosen();
    showRange(undefined);
    labeling.offer(others[object]?.place ? undefined : others[object]);
    trips?.point();
    if (choice < 0) {
      if (findingWorth) listPicks();
      else if (!panelStays) panel.close();
      return;
    }
    const pick = findingWorth ? picks.about(picks.pickOf(choice)) : undefined;
    if (object >= 0) {
      panel.showObject(others[object], pick);
      motion.keepInView();
      motion.redraw();
      return;
    }
    const star = choices.starOf(choice);
    panel.wait();
    detailsOf(star).then((details) => {
      if (chosen !== choice) return;
      const source = starAt(stars, star, details);
      showRange(stellarRange(source));
      panel.show(source, photographed, pick);
      nameStar(star, source);
      labeling.offer({ simbad: details?.simbad });
      motion.keepInView();
      motion.redraw();
    });
    motion.redraw();
  }

  const around = { travel, projection, stage: area };
  const flyTo = (spot: Spot) => {
    steering.reset();
    motion.fly(flightBetween(motion.wanted, spot, around));
  };

  function findWorth(on: boolean) {
    findingWorth = on;
    pointedPick = -1;
    viewer.toggleAttribute("data-worth-finding", on);
    stopButtons?.abort();
    if (!on) return;
    stopButtons = new AbortController();
    pickButtons(
      viewer,
      offered,
      {
        onPick: goToPick,
        onPoint(pick) {
          pointedPick = pick;
          highlightPick();
          motion.redraw();
        },
        onStep: (step) => goToPick(picks.pickOf(chosen) + step),
        onSeeAll: seeAll,
      },
      stopButtons.signal,
    );
  }

  function highlightPick() {
    const chosenPick = findingWorth && chosen >= 0 ? picks.pickOf(chosen) : -1;
    marks.highlight(
      picks.choicesOf(pointedPick >= 0 ? pointedPick : chosenPick),
    );
  }

  function listPicks() {
    panel.showPicks();
    motion.redraw();
  }

  function flyToPick(pick: number) {
    const [first] = picks.choicesOf(pick);
    const object = others[choices.objectOf(first)];
    if (!object)
      return flyTo(spotBeforeStars(picks.choicesOf(pick).map(placeOf), around));
    const { x, y, rx, ry } = object.outline;
    flyTo(spotBeforeObject({ x, y, size: 2 * Math.max(rx, ry) }, around));
  }

  function goToPick(pick: number) {
    const [first] = picks.choicesOf(pick);
    if (first === undefined) return;
    pointedPick = -1;
    // The list's buttons are gone once the panel describes the pick, so the
    // viewer's keys need the focus.
    if (chosen < 0) viewer.focus();
    choose(first);
    flyToPick(pick);
  }

  // The whole photograph, from Earth, with everything worth finding ringed.
  function seeAll() {
    viewer.focus();
    choose(-1);
    flyTo({ along: 0, x: scene.width / 2, y: scene.height / 2 });
  }

  function stopFinding() {
    findWorth(false);
    showGroup(undefined);
    choose(-1);
    report();
  }

  function nameStar(star: number, source: ChosenStar) {
    const simbad = source.details?.simbad;
    if (simbad) simbadOfStar.set(star, simbad);
    marks.nameStar(star, starTag(source));
  }

  // Where a star or object is in the view's space. Objects lie on the photograph.
  function placeOf(choice: number) {
    const object = choices.objectOf(choice);
    if (object >= 0) {
      const { x, y } = others[object].outline;
      return projection.place(x, y, nebula);
    }
    const star = choices.starOf(choice);
    return projection.place(stars.x[star], stars.y[star], stars.distance[star]);
  }

  let resting = 0;
  function report() {
    clearTimeout(resting);
    resting = window.setTimeout(() => {
      reportNow();
      trips?.onRest();
    }, REST_MS);
  }
  function reportNow() {
    clearTimeout(resting);
    onRest?.(viewOf());
  }

  function viewOf(): View {
    const { wanted } = motion;
    const view: View = {};
    if (wanted.along < 0) {
      return { sky: Math.round(travel.tripAt(wanted.along) * 100) / 100 };
    }
    const lightYears = Math.round(travel.lightYearsFromEarth(wanted.along));
    if (lightYears >= NEAR_EARTH) {
      const [ra, dec] = pixelToSky(solve, wanted.x, wanted.y);
      view.place = { lightYears, ra, dec };
    }
    if (findingWorth) view.worthFinding = true;
    else if (group) view.group = group;
    const object = choices.objectOf(chosen);
    if (object >= 0) view.object = others[object].simbad;
    const star = choices.starOf(chosen);
    if (star >= 0) {
      const [ra, dec] = pixelToSky(solve, stars.x[star], stars.y[star]);
      view.star = { ra, dec };
    }
    return view;
  }

  function showGroup(shown: Group | undefined) {
    group = shown;
    groupObjects = objectsIn(group, others);
    groupStars = (group?.stars ?? [])
      .map(finder.on)
      .filter((star) => star >= 0);
    marks.showGroup(groupObjects, groupStars);
    for (const star of groupStars)
      detailsOf(star).then((details) => {
        if (group !== shown) return;
        nameStar(star, starAt(stars, star, details));
        motion.redraw();
      });
    motion.redraw();
  }

  function goTo(
    { place, star, object, sky, group, worthFinding }: View,
    jump = false,
  ) {
    steering.reset();
    findWorth(Boolean(worthFinding) && picks.count > 0);
    showGroup(findingWorth ? picks.group : group);
    // The star or object is chosen first, so a place past the photograph's
    // edges that keeps it on the stage is allowed.
    if (object) {
      const named = objects.named(object);
      choose(named >= 0 && objects.canChoose(named) ? named : -1);
    } else choose(star ? choices.ofStar(finder.on(star)) : -1);
    if (place) {
      const lightYears = Math.min(
        travel.closest,
        Math.max(0, place.lightYears),
      );
      const [x, y] = skyToPixel(solve, place.ra, place.dec);
      motion.position(travel.alongAt(lightYears), x, y, true);
    } else if (sky !== undefined && sky < 1 && trip) {
      motion.position(
        travel.alongInTrip(Math.max(0, sky)),
        scene.width / 2,
        scene.height / 2,
        true,
      );
    } else {
      // A view with no place is at Earth.
      motion.position(0, motion.wanted.x, motion.wanted.y);
    }
    if (jump) motion.jump();
    // A view that goes on from another already is where it should be.
    const pick = findingWorth ? picks.pickOf(chosen) : -1;
    if (pick >= 0 && !place && !(jump && departure)) flyToPick(pick);
  }

  const resizes = new ResizeObserver(() => {
    // A window can briefly shrink to nothing during a resize. Keep the last
    // usable projection until the stage has room again.
    if (!stage.clientWidth || !stage.clientHeight) return;
    measure();
    // A different shape of stage shows more or less of the photograph.
    motion.moveTo(motion.wanted.along, motion.wanted.x, motion.wanted.y);
    motion.keepInView();
    // Resizing the canvas clears it, so it's drawn again before the screen
    // updates. Otherwise it would flash while the panel slides open.
    draw();
  });
  resizes.observe(stage);
  resizes.observe(viewer);

  motion.travelTo(0);
  if (opening) goTo(opening, true);
  const goingOn =
    departure &&
    goingOnFrom(departure, {
      keeping,
      view: opening,
      nebula,
      closest: travel.closest,
    });
  if (goingOn) {
    motion.resume(goingOn);
    if (keeping === "size") steering.carryOn(departure?.aim);
    gestures.goOn();
  }
  trips =
    distances &&
    chooseTrip(
      {
        ...distances,
        onNotice(object) {
          scale.markObject(object);
          distances.onNotice(object);
        },
      },
      {
        motion,
        projection,
        travel,
        stage: area,
        steering,
        mouseAt: () => gestures.pointedAt,
        viewed: viewOf,
        signal,
      },
    );
  trips?.point();
  if (departure?.shot) {
    thumbGap = departure.thumb - Number(controls.slider.value);
    scale.trailBy(thumbGap);
    // A star moves over the photograph even while that keeps still.
    marksWait =
      shots.movesPhotographTo(motion.shown) ||
      choices.starOf(chosen) >= 0 ||
      groupStars.length > 0;
    if (marksWait) controls.marks.style.opacity = "0";
  }

  return {
    /** Glides to a view's place, or to Earth if it has none, and chooses its star or object. */
    goTo(view: View) {
      goTo(view);
    },
    /** Lists what's worth finding, from Earth. */
    listPicks() {
      findWorth(picks.count > 0);
      showGroup(picks.group);
      seeAll();
    },
    /** Calls `onRest` without waiting for the reader to stop moving. */
    reportNow,
    /** What the reader is looking at. */
    view: viewOf,
    /** Labels the other objects in the photograph, over what a link shows, or takes their labels away. */
    showLabels(on: boolean) {
      labeled = on;
      marks.showLabels(on);
      motion.redraw();
    },
    /**
     * Stops drawing and lets go of the stage, and says how the view was, for
     * the next to go on from. When one opens at once, `panelStays` leaves the
     * panel for it to fill or close, so the panel doesn't start to slide shut.
     */
    leave({ panelStays = false } = {}): Departure {
      const { moment } = motion;
      const lightYears = travel.lightYearsFromEarth(motion.shown.along);
      const thumb = Number(controls.slider.value);
      findWorth(false);
      choose(-1, panelStays);
      stop.abort();
      resizes.disconnect();
      motion.stop();
      const pressed = gestures.stop();
      clearTimeout(resting);
      controls.marks.style.opacity = "";
      viewer.removeAttribute("data-on-trip");
      const { aim } = steering;
      return { shot: lastShot, moment, pressed, aim, lightYears, thumb };
    },
  };
}
