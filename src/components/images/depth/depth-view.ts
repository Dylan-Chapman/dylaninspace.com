/** Opens the 3D view on the stage and connects its parts. */
import config from "@/config.mjs";
import type { ObjectInView } from "@/utils/other-objects";
import { fileFor, type PhotoFile } from "@/utils/photo-files";
import {
  readStars,
  pixelToSky,
  skyToPixel,
  type PlateSolve,
  type StarDetails,
} from "@/utils/stars";
import { offersTrip } from "../offers-trip";
import { pointOn } from "../point-on";
import { distanceScale } from "./distance-scale";
import { fadedToward } from "./fade";
import { choicesOf } from "./choices";
import { objectFinder } from "./find-object";
import { starFinder } from "./find-star";
import { stageGestures } from "./gestures";
import { viewKeys } from "./keys";
import { createMotion } from "./motion";
import { projectionFor } from "./projection";
import { createRenderer, loadTexture, webgl2On } from "./renderer";
import { starDetailsFrom } from "./star-details";
import { starVertices } from "./star-light";
import { stageOnCanvas } from "./stage-on-canvas";
import { starMarks } from "./star-marks";
import { NEAR_EARTH, travelFor, whereStarsEnd } from "./travel";
import { tripDrawing } from "./trip-drawing";
import type { SkyData } from "./trip-moment";
import { tripView } from "./trip-view";
import { chosenPanel } from "../panel/chosen-panel";
import { groupHas, stepThrough, type Group, type SkyPoint } from "../group";
import { nameOf } from "./star-description/simbad";
import { labelChoices } from "../panel/label-choices";
import { skyLookup } from "../sky-lookup";

export interface Scene {
  /**
   * The photograph's files and the starless one's, each going from its
   * smallest copy to its full size, and the stars.
   */
  photograph: PhotoFile[];
  starless: PhotoFile[];
  stars: string;
  /**
   * The folder of star details, if the image has them; without them, a star
   * is described by its distance alone.
   */
  details?: string;
  /** How far away the photographed object is, in light-years. */
  distance: number;
  /** What to call the photographed object, such as "the Rosette Nebula". */
  name?: string;
  /** Whether the photographed object is another galaxy. */
  galaxy?: boolean;
  plateSolve: PlateSolve;
  width: number;
  height: number;
  /**
   * The sky the trip in from the ground starts from, if the photograph
   * climbs high enough for one.
   */
  sky?: string;
  /** The other objects the entry lists in the photograph, which the reader can choose as they choose stars. */
  others?: ObjectInView[];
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

/**
 * Where the reader is, in terms that stay true if the photograph is cropped
 * or saved at another size: how far from Earth, in light-years, and the
 * right ascension and declination, in degrees, of the point of the sky in
 * the middle of the view.
 */
interface Place {
  lightYears: number;
  ra: number;
  dec: number;
}

/**
 * What the reader is looking at: where they are, or nothing at Earth, and
 * the star they've chosen, if any, by its right ascension and declination in
 * degrees, or the object they've chosen, by the name the entry lists it
 * under. On the trip in from the ground, before Earth, `sky` says how far
 * through it they are, from 0 on the ground to 1 at Earth. `group` is what a
 * link in the image's text shows together.
 */
export interface View {
  place?: Place;
  star?: SkyPoint;
  object?: string;
  sky?: number;
  group?: Group;
}

// How long the reader has to stop moving, in milliseconds, before the view
// reports where they are, well before the glide itself finishes.
const REST_MS = 300;

/**
 * Opens the 3D view on the stage, once the photographs and stars have
 * loaded, and returns how to change the view and how to close it again. It
 * opens at Earth, or at `opening` if there is one. Whenever the reader stops
 * moving or chooses a star or an object, `onRest` is called with what they're
 * looking at. Aborting `cancel` before it has loaded stops it opening at all.
 */
export async function openDepthView(
  scene: Scene,
  controls: Controls,
  opening?: View,
  onRest?: (view: View) => void,
  cancel?: AbortSignal,
) {
  const { stage } = controls;
  const viewer = stage.closest("dialog")!;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute";
  const tripCanvas = document.createElement("canvas");
  tripCanvas.className = "pointer-events-none absolute";
  // The canvases reach past the stage to the viewer's edges, so the view
  // shows through the see-through bars and panel around it. Everything that
  // places the view measures the stage alone.
  const { measured: area, measure } = stageOnCanvas(stage, viewer, [
    canvas,
    tripCanvas,
  ]);
  const gl = webgl2On(canvas);

  // The photograph with its stars shows only near Earth, no larger than the
  // screen; the reader comes much closer to the starless one, so it's as
  // large as the GPU can hold.
  const screenSize =
    Math.max(screen.width, screen.height) * window.devicePixelRatio;
  const largestTexture: number = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const [photograph, starless, stars, sky] = await Promise.all([
    loadTexture(gl, fileFor(scene.photograph, screenSize).src, screenSize),
    loadTexture(gl, fileFor(scene.starless, largestTexture).src),
    fetch(scene.stars)
      .then((response) => {
        if (!response.ok) throw new Error(`No stars at ${scene.stars}`);
        return response.arrayBuffer();
      })
      .then(readStars),
    // Without its sky, the 3D view still opens, at Earth.
    scene.sky
      ? fetch(scene.sky)
          .then(
            (response) =>
              (response.ok ? response.json() : undefined) as Promise<
                SkyData | undefined
              >,
          )
          .catch(() => undefined)
      : undefined,
  ]);
  // A view that opened after the reader left would take over the panel the
  // photograph shares with it.
  if (cancel?.aborted) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cancel.throwIfAborted();
  }

  const solve = scene.plateSolve;
  const nebula = scene.distance;
  const starDistances = stars.distance.toSorted();
  const typicalStarDistance = starDistances[stars.count >> 1] ?? nebula;
  const trip = sky && offersTrip() ? sky : undefined;
  const travel = travelFor(
    nebula,
    whereStarsEnd(starDistances),
    trip !== undefined,
  );
  const projection = projectionFor(scene, area, travel);
  const vertices = starVertices(stars, projection.place);
  const renderer = createRenderer(gl, {
    photograph,
    starless,
    width: scene.width,
    height: scene.height,
    onPlane: projection.onPlane,
    stars: vertices,
    // The same as the plain viewer's, so switching views doesn't change it.
    background: getComputedStyle(viewer).backgroundColor,
  });
  stage.prepend(canvas);
  canvas.after(tripCanvas);
  // The canvases have a size only once they're on the page.
  measure();
  const tripDrawn = trip && tripDrawing(tripCanvas, trip);

  const stop = new AbortController();
  const signal = stop.signal;
  const detailsOf = starDetailsFrom(scene.details);
  const others = scene.others ?? [];
  // The chosen star or object, as `choices` numbers them, or -1.
  let chosen = -1;
  // What a link from the text shows together, the objects and the stars in
  // it, and whether every object is labeled over it.
  let group: Group | undefined;
  let groupObjects: number[] = [];
  let groupStars: number[] = [];
  let labeled = false;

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
        report();
      },
      onFrame(elapsed) {
        const fading = draw(elapsed);
        gestures.afterFrame();
        return fading;
      },
    },
  );
  const scale = distanceScale(controls, nebula, travel, {
    galaxy: scene.galaxy ?? false,
    onSlide: (along) => motion.glideTo(along),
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
  const choices = choicesOf(finder, stars.count, objects);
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
    name: scene.name ?? "the photographed object",
    galaxy: scene.galaxy ?? false,
  };
  const panel = chosenPanel(controls.about, {
    pointOnStage: (event) => pointOn(stage, event),
    onClose: () => choose(-1),
    signal,
  });

  const gestures = stageGestures(stage, {
    motion,
    travel,
    projection,
    finder: choices,
    choose,
    prefetch: (choice) => {
      if (choices.isStar(choice)) detailsOf(choice);
    },
    onTravel: () => panel.showDetails(false),
    tripPairAt: ({ x, y }) => tripDrawn?.pairAt([x, y]),
    lookUp: skyLookup(
      stage,
      (point) =>
        projection.onPhotograph(motion.shown, projection.fromMiddle(point)),
      signal,
    ).tap,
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
              ...groupObjects.filter(objects.onStage).map(choices.ofObject),
              ...groupStars.filter(finder.onStage),
            ],
            chosen,
            step,
          )
        : choices.next(chosen, step),
    signal,
  });

  // How far the photograph's own stars have faded to the drawn ones. It
  // follows the reader's distance over time rather than at once.
  let fade: number | undefined;

  // Draws the view, fading by as much as `elapsed` milliseconds allow, and
  // says whether the fade has further to go.
  function draw(elapsed = 0) {
    if (!canvas.width || !canvas.height) return false;
    const { fromEarth, eye, aim } = projection.camera(motion.shown);
    const along = motion.shown.along;
    const onTrip = tripFrame(along);
    const wantedFade = projection.starsDrawn(along, typicalStarDistance);
    fade =
      fade === undefined ? wantedFade : fadedToward(fade, wantedFade, elapsed);
    renderer.draw({
      fade,
      eye,
      aim,
      tanHalf: projection.halfHeightOfView(),
      pixelsPerPixel: projection.canvasPixelsPerPhotoPixel(),
      edges: projection.photographOnStage(aim, along),
      chosen: choices.isStar(chosen) ? chosen : -1,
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
      scale.showDistance(fromEarth);
    }
    marks.show({ eye, aim, along }, chosen, gestures.hovered);
    return fade !== wantedFade;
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
      { width: area.clientWidth, height: area.clientHeight },
    )(travel.tripAt(along));
  }

  // Chooses a star or an object, or with -1 deselects it. The panel waits
  // for a star's details, so its text doesn't change while the reader is
  // reading it.
  function choose(choice: number) {
    // A star or object is chosen at Earth, past the trip in from the ground.
    if (choice >= 0 && motion.wanted.along < 0) {
      motion.go(0, motion.wanted.x, motion.wanted.y);
    }
    chosen = choice;
    motion.keepOnStage(choice < 0 ? undefined : placeOf(choice));
    marks.choose(choice);
    const object = choices.objectOf(choice);
    if (choice < 0 || object >= 0) scale.showRange(undefined);
    labeling.offer(others[object]);
    if (choice < 0) return panel.close();
    if (object >= 0) {
      panel.showObject(others[object]);
      keepInView();
      motion.redraw();
      return;
    }
    const star = choice;
    panel.wait();
    const [likely, nearest, farthest] = [
      stars.distance[star],
      stars.nearest[star],
      stars.farthest[star],
    ];
    detailsOf(star).then((details) => {
      if (chosen !== star) return;
      panel.show(
        {
          likely,
          nearest,
          farthest,
          magnitude: stars.magnitude[star] / 1000,
          details,
        },
        photographed,
      );
      nameStar(star, details);
      labeling.offer({ simbad: details?.simbad });
      keepInView();
      motion.redraw();
    });
    scale.showRange({ nearest, likely, farthest });
    motion.redraw();
  }

  function nameStar(star: number, details: StarDetails | undefined) {
    if (details?.simbad) simbadOfStar.set(star, details.simbad);
    const name = nameOf(details);
    if (name) marks.nameStar(star, name);
  }

  // Where a star or object is in the view's space. Objects lie on the photograph.
  function placeOf(choice: number) {
    const object = choices.objectOf(choice);
    if (object >= 0) {
      const { x, y } = others[object].outline;
      return projection.place(x, y, nebula);
    }
    return projection.place(
      stars.x[choice],
      stars.y[choice],
      stars.distance[choice],
    );
  }

  // Moves the view as little as brings the chosen star or object onto the stage.
  function keepInView() {
    if (chosen < 0) return;
    const { wanted } = motion;
    const [x, y] = projection.nearestMiddleKeeping(placeOf(chosen), wanted);
    if (x !== wanted.x || y !== wanted.y) motion.go(wanted.along, x, y);
  }

  let resting = 0;
  function report() {
    clearTimeout(resting);
    resting = window.setTimeout(() => onRest?.(viewOf()), REST_MS);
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
    else if (chosen >= 0) {
      const [ra, dec] = pixelToSky(solve, stars.x[chosen], stars.y[chosen]);
      view.star = { ra, dec };
    }
    return view;
  }

  function showGroup(shown: Group | undefined) {
    group = shown;
    groupObjects = others.flatMap((object, i) =>
      groupHas(group, object) ? [i] : [],
    );
    groupStars = (group?.stars ?? [])
      .map(finder.on)
      .filter((star) => star >= 0);
    marks.showGroup(groupObjects, groupStars);
    for (const star of groupStars)
      detailsOf(star).then((details) => {
        if (group !== shown) return;
        nameStar(star, details);
        motion.redraw();
      });
    motion.redraw();
  }

  function goTo({ place, star, object, sky, group }: View, jump = false) {
    showGroup(group);
    // The star or object is chosen first, so a place past the photograph's
    // edges that keeps it on the stage is allowed.
    if (object) choose(choices.ofObject(objects.named(object)));
    else choose(star ? finder.on(star) : -1);
    if (place) {
      const lightYears = Math.min(
        travel.closest,
        Math.max(0, place.lightYears),
      );
      const [x, y] = skyToPixel(solve, place.ra, place.dec);
      motion.go(travel.alongAt(lightYears), x, y, true);
    } else if (sky !== undefined && sky < 1 && trip) {
      motion.go(
        travel.alongInTrip(Math.max(0, sky)),
        scene.width / 2,
        scene.height / 2,
      );
    } else {
      // A view with no place is at Earth.
      motion.go(0, motion.wanted.x, motion.wanted.y);
    }
    if (jump) motion.jump();
  }

  const resizes = new ResizeObserver(() => {
    measure();
    // A different shape of stage shows more or less of the photograph.
    motion.moveTo(motion.wanted.along, motion.wanted.x, motion.wanted.y);
    keepInView();
    // Resizing the canvas clears it, so it's drawn again before the screen
    // updates. Otherwise it would flash while the panel slides open.
    draw();
  });
  resizes.observe(stage);
  resizes.observe(viewer);

  motion.travelTo(0);
  if (opening) goTo(opening, true);

  return {
    /** Glides to a view's place, or to Earth if it has none, and chooses its star or object. */
    goTo(view: View) {
      goTo(view);
    },
    /** Labels the other objects in the photograph, over what a link shows, or takes their labels away. */
    showLabels(on: boolean) {
      labeled = on;
      marks.showLabels(on);
      motion.redraw();
    },
    /** Stops drawing, removes the view and frees its memory on the GPU. */
    close() {
      choose(-1);
      stop.abort();
      resizes.disconnect();
      motion.stop();
      gestures.stop();
      clearTimeout(resting);
      renderer.close();
      canvas.remove();
      tripCanvas.remove();
      viewer.removeAttribute("data-on-trip");
    },
  };
}
