/** Opens the 3D view on the stage and connects its parts. */
import config from "@/config.mjs";
import type { ObjectInView } from "@/utils/other-objects";
import type { PhotoFile } from "@/utils/photo-files";
import { pixelToSky, skyToPixel } from "@/utils/stars";
import type { DepthData } from "../shared/depth-data";
import type { View } from "../shared/view";
import { offersTrip } from "../shared/offers-trip";
import { pointOn } from "../shared/point-on";
import { arrivalFrom, type Shot } from "./arrival";
import { distanceScale } from "./distance-scale";
import { smoothstep } from "./ease";
import { fadedToward } from "./fade";
import { choicesOf } from "./choices";
import { objectFinder } from "./find-object";
import { starFinder } from "./find-star";
import { stageGestures, type Heading, type Pressed } from "./gestures";
import { viewKeys } from "./keys";
import type { LoadedDepth } from "./load-depth";
import { createMotion, stoppedAt, type Moment } from "./motion";
import {
  aimedAt,
  headedWhileSettingOff,
  shownAtAnother,
  type Destination,
} from "./object-trip";
import { projectionFor, type Spot } from "./projection";
import { starDetailsFrom } from "../shared/star-details";
import { stageOnCanvas } from "./stage-on-canvas";
import { starMarks } from "./star-marks";
import { NEAR_EARTH, travelFor, whereStarsEnd } from "./travel";
import { tripDrawing } from "./trip-drawing";
import { tripView } from "./trip-view";
import { chosenPanel } from "../panel/chosen-panel";
import { objectsIn, stepThrough, type Group } from "../shared/group";
import {
  starAt,
  type ChosenStar,
} from "../shared/star-description/chosen-star";
import { starTag, stellarRange } from "../shared/star-description/summary";
import { labelChoices } from "../panel/label-choices";

export interface Scene extends DepthData {
  /**
   * The photograph's files and the starless one's, each going from its
   * smallest copy to its full size.
   */
  photograph: PhotoFile[];
  starless: PhotoFile[];
  width: number;
  height: number;
  /** The other objects the entry lists in the photograph, which the reader can choose as they choose stars. */
  others?: ObjectInView[];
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
// The rest of the photograph has dimmed this share of the way to the object the
// reader is headed to, a few turns of the wheel from Earth.
const DIMMED_BY = 0.025;

/** What a view leaves for the next, when the photograph is set at another distance. */
export interface Departure {
  /** What it showed last, or nothing on the trip in from the ground. */
  shot?: Shot;
  moment: Moment;
  pressed: Pressed;
  /** How far from Earth the reader was, in light-years, and where the slider's thumb was. */
  lightYears: number;
  thumb: number;
}

/** The distances the photograph can be set at, for a photograph whose objects lie at very different ones. */
export interface Distances {
  destinations: Destination[];
  current: Destination;
  /** Whether what the reader travels toward still chooses where they're headed, which a link or a button stops until they've been back to Earth. */
  choosing: boolean;
  /**
   * Called as the reader sets off toward another destination, or comes back
   * to Earth, with where they're headed now and what they've chosen.
   */
  onSetOff: (to: Destination, kept: View) => void;
  /** Called at Earth with where the reader would go from there, as they point at things. */
  onPoint: (to: Destination) => void;
  /** Called when the reader stops at an object shown at another's distance, and with nothing once they move on. */
  onNotice: (object: Destination | undefined) => void;
}

/**
 * Opens the 3D view of a scene on the stage, drawing what `loaded` holds, and
 * returns how to change the view and how to close it again. It opens at
 * Earth, or at `opening` if there is one. After another view's `departure`,
 * it goes on from there if `opening` names no place: where the photograph
 * looks the same size, or if it's `staying`, as far from Earth, unless that's
 * past what they're now headed to. Whenever the reader
 * stops moving or chooses a star or an object, `onRest` is called with what
 * they're looking at.
 */
export function openDepthView(
  scene: Scene,
  loaded: LoadedDepth,
  controls: Controls,
  {
    opening,
    departure,
    staying = false,
    distances,
    onRest,
  }: {
    opening?: View;
    departure?: Departure;
    staying?: boolean;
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
  // Which way the reader last traveled by scrolling, pinching or a key, or
  // nothing once they've moved the view another way.
  let heading: Heading | undefined;

  const motion = createMotion(
    { along: 0, x: scene.width / 2, y: scene.height / 2 },
    {
      travel,
      projection,
      onMove() {
        // Stars and objects are chosen past Earth, so heading back onto the
        // trip in from the ground lets go of the choice.
        if (chosen >= 0 && motion.wanted.along < 0) choose(-1);
        scale.goingTo(motion.headingTo);
        if (noticed && !atAnother()) notice(undefined);
        report();
      },
      onFrame(elapsed) {
        const fading = draw(elapsed);
        passEarth();
        gestures.afterFrame();
        return fading;
      },
    },
  );
  const scale = distanceScale(controls, nebula, travel, {
    galaxy: scene.galaxy ?? false,
    onSlide: (along) => {
      heading = undefined;
      thumbGap = 0;
      motion.glideTo(along);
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
  });
  const choices = choicesOf(finder, objects);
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
    onClose: () => choose(-1),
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
      heading = next;
      panel.showDetails(false);
    },
    tripPairAt: ({ x, y }) => tripDrawn?.pairAt([x, y]),
    nameAt: marks.namedAt,
    lookUp: (event) => lookUp?.(event) ?? false,
    onPoint: point,
    pressed: departure?.pressed,
    signal,
  });
  viewKeys(viewer, controls.slider, area, {
    motion,
    travel,
    projection,
    chosen: () => chosen,
    choose,
    next: (step) =>
      group && !labeled
        ? stepThrough(
            [
              ...groupObjects.filter(objects.onStage),
              ...groupStars.filter(finder.onStage).map(choices.ofStar),
            ],
            chosen,
            step,
          )
        : choices.next(chosen, step),
    onTravel: (next) => (heading = next),
    signal,
  });

  // The object the reader was last told is shown at another's distance.
  let noticed: Destination | undefined;

  // How far the photograph's own stars have faded to the drawn ones. It
  // follows the reader's distance over time rather than at once.
  let fade = departure?.shot?.fade;
  let arrival = departure?.shot && arrivalFrom(departure.shot);
  let lastShot: Shot | undefined;
  // How far the slider's thumb was from its place when the view opened.
  let thumbGap = 0;
  // The names and rings are placed for where the view is going.
  controls.marks.style.opacity = arrival ? "0" : "";

  function arrived() {
    arrival = undefined;
    scale.trailBy(0);
    controls.marks.style.opacity = "";
  }

  // The photographed object's own trip shows the whole photograph as it is.
  const headed = distances?.current.to ? distances.current.outline : undefined;

  // What the view shows at a spot, before any move from another distance.
  function shotAt(spot: Spot, fade: number): Shot {
    const { eye, aim } = projection.camera(spot);
    return {
      eye,
      toward: [0, 1].map((axis) => (aim[axis] - eye[axis]) / (nebula - eye[2])),
      photo: {
        x: spot.x,
        y: spot.y,
        scale: projection.photoPixelsPerPixel(spot.along),
      },
      fade,
      headed: headed && {
        outline: headed,
        dim: smoothstep(0, DIMMED_BY, eye[2] / nebula),
      },
    };
  }

  // Draws the view, fading by as much as `elapsed` milliseconds allow, and
  // says whether the fade has further to go.
  function draw(elapsed = 0) {
    if (!canvas.width || !canvas.height) return false;
    const { eye, aim } = projection.camera(motion.shown);
    const along = motion.shown.along;
    const onTrip = tripFrame(along);
    const wantedFade = projection.starsDrawn(along, typicalStarDistance);
    const moving = arrival?.next(shotAt(motion.shown, wantedFade), elapsed);
    if (arrival && !moving) arrived();
    if (arrival) scale.trailBy(thumbGap * arrival.left);
    fade = moving
      ? fadedToward(fade ?? moving.fade, moving.fade, elapsed)
      : fade === undefined
        ? wantedFade
        : fadedToward(fade, wantedFade, elapsed);
    const shot = { ...(moving ?? shotAt(motion.shown, fade)), fade };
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
    return moving !== undefined || fade !== wantedFade;
  }

  // Whether the reader has left Earth, and whether where they're headed can
  // still follow what they point at as they leave. A trip a link chose holds
  // until they've been out and come back.
  let away = false;
  let choosing = distances?.choosing ?? false;
  // Whether the reader was already on the way back to Earth when a link chose
  // the trip, so getting there doesn't let go of it.
  let stillReturning = false;

  const isAway = () =>
    travel.lightYearsFromEarth(motion.shown.along) >= NEAR_EARTH;

  // Chooses where the reader is headed as they leave Earth, by what they
  // point at, and lets go of it once they're back. Everything looks the same
  // from Earth at any distance, so changing it there can't be seen.
  function passEarth() {
    if (!distances) return;
    const wasAway = away;
    away = isAway();
    if (away === wasAway) {
      if (away) headWhileSettingOff();
      return;
    }
    const [photographed] = distances.destinations;
    if (!away) {
      if (!stillReturning) {
        choosing = true;
        setOff(photographed);
      }
      stillReturning = false;
    } else if (choosing && heading?.forward) {
      setOff(destinationToward(pointedAt(heading.at)));
    }
    point();
  }

  function headWhileSettingOff() {
    if (!distances || !choosing || !heading?.forward) return;
    const { destinations, current } = distances;
    const next = headedWhileSettingOff(destinations, current, {
      toward: pointedAt(heading.at),
      scale: projection.photoPixelsPerPixel(motion.shown.along),
      grown: grownAt(motion.wanted.along),
    });
    setOff(next);
  }

  // Says where the reader would go from Earth, by what's under the mouse.
  function point() {
    if (!distances) return;
    const free = choosing && !away && motion.shown.along >= 0;
    distances.onPoint(
      free ? destinationToward(pointedAt()) : distances.current,
    );
  }

  const destinationToward = (pixel: number[]) => {
    const { destinations } = distances!;
    const scale = projection.photoPixelsPerPixel(motion.shown.along);
    return aimedAt(destinations, pixel, scale) ?? destinations[0];
  };

  // How many times larger the photograph is than from Earth.
  const grownAt = (along: number) =>
    projection.photoPixelsPerPixel(0) / projection.photoPixelsPerPixel(along);

  // The photograph's pixel at a point of the stage, or without one, under the
  // mouse or in the middle.
  const pointedAt = (at = gestures.pointedAt) =>
    projection.onPhotograph(
      motion.shown,
      at ? projection.fromMiddle(at) : [0, 0],
    );

  function setOff(to: Destination) {
    if (!distances || to === distances.current) return;
    const { group, star, object } = viewOf();
    // Waits for this frame to end, since this view closes.
    queueMicrotask(() => {
      if (!signal.aborted) distances.onSetOff(to, { group, star, object });
    });
  }

  // The object the reader is looking at, if the photograph is set at another's
  // distance.
  function atAnother() {
    const { along, x, y } = motion.wanted;
    if (!distances || along <= 0) return undefined;
    const scale = projection.photoPixelsPerPixel(along);
    return shownAtAnother(distances.destinations, distances.current, {
      middle: [x, y],
      grown: grownAt(along),
      shorterSide: Math.min(area.clientWidth, area.clientHeight) * scale,
    });
  }

  function notice(object: Destination | undefined) {
    if (object === noticed) return;
    noticed = object;
    scale.markObject(object);
    distances?.onNotice(object);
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
    const object = choices.objectOf(choice);
    showRange(undefined);
    labeling.offer(others[object]);
    if (choice < 0) {
      if (!panelStays) panel.close();
      return;
    }
    if (object >= 0) {
      panel.showObject(others[object]);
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
      panel.show(source, photographed);
      nameStar(star, source);
      labeling.offer({ simbad: details?.simbad });
      motion.keepInView();
      motion.redraw();
    });
    motion.redraw();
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
      notice(atAnother());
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
    if (group) view.group = group;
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

  function goTo({ place, star, object, sky, group }: View, jump = false) {
    heading = undefined;
    showGroup(group);
    // The star or object is chosen first, so a place past the photograph's
    // edges that keeps it on the stage is allowed.
    if (object) choose(objects.named(object));
    else choose(star ? choices.ofStar(finder.on(star)) : -1);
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
  if (departure && !opening?.place && opening?.sky === undefined) {
    const share = departure.lightYears / nebula;
    motion.resume(
      staying && departure.lightYears <= travel.closest
        ? stoppedAt(departure.moment, share)
        : departure.moment,
    );
    gestures.goOn();
  }
  away = isAway();
  stillReturning = !choosing && away && motion.wanted.along <= 0;
  if (departure && arrival) {
    thumbGap = departure.thumb - Number(controls.slider.value);
    scale.trailBy(thumbGap);
  }

  return {
    /** Glides to a view's place, or to Earth if it has none, and chooses its star or object. */
    goTo(view: View) {
      goTo(view);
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
      choose(-1, panelStays);
      stop.abort();
      resizes.disconnect();
      motion.stop();
      const pressed = gestures.stop();
      clearTimeout(resting);
      controls.marks.style.opacity = "";
      viewer.removeAttribute("data-on-trip");
      return { shot: lastShot, moment, pressed, lightYears, thumb };
    },
  };
}
