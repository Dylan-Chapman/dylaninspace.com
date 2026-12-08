/**
 * The 3D view: the photograph placed at the photographed object's distance,
 * with the real stars in front of and behind it, which the reader travels
 * through from Earth. The viewer loads this only when it's opened.
 */
import {
  readStars,
  pixelToSky,
  skyToPixel,
  type PlateSolve,
} from "@/utils/stars";
import { pointOn } from "../point-on";
import { distanceScale } from "./distance-scale";
import { starFinder } from "./find-star";
import { stageGestures } from "./gestures";
import { viewKeys } from "./keys";
import { createMotion } from "./motion";
import { NEAREST_MARK, projectionFor } from "./projection";
import { createRenderer, fitCanvas, loadTexture, webgl2On } from "./renderer";
import { starDetailsFrom } from "./star-details";
import { starVertices } from "./star-light";
import { starMarks } from "./star-marks";
import { starPanel } from "./star-panel";
import { NEAR_EARTH, travelFor } from "./travel";

export interface Scene {
  /** The photograph, the starless one at the same size, and the stars. */
  photograph: string;
  starless: string;
  stars: string;
  /**
   * Where each group of star details is, if the image has them: the first
   * group at `${details}/0.json`. Without them, a chosen star is described
   * from its distance alone.
   */
  details?: string;
  /** How far away the photographed object is, in light-years. */
  distance: number;
  /** What to call the photographed object, such as "the Rosette Nebula". */
  name?: string;
  plateSolve: PlateSolve;
  width: number;
  height: number;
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
  /** The marks over the stage for a chosen star. */
  marks: HTMLElement;
  /** The panel that describes a chosen star. */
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
export interface Place {
  lightYears: number;
  ra: number;
  dec: number;
}

/**
 * What the reader is looking at: where they are, or nothing at Earth, and
 * the star they've chosen, if any, by its right ascension and declination in
 * degrees.
 */
export interface View {
  place?: Place;
  star?: { ra: number; dec: number };
}

// How long the reader has to stop moving, in milliseconds, before the view
// reports where they are. The glide itself takes several seconds to finish.
const REST_MS = 300;
// How far inside the stage's edges the view keeps a chosen star, in pixels,
// when the panel about it takes room from the stage.
const KEEP_CLEAR = 48;

/**
 * Opens the 3D view on the stage, once the photographs and stars have
 * loaded, and returns how to change the view and how to close it again. It
 * opens at Earth, or at `opening` if there is one. Whenever the reader stops
 * moving or chooses a star, `onRest` is called with what they're looking at.
 */
export async function openDepthView(
  scene: Scene,
  controls: Controls,
  opening?: View,
  onRest?: (view: View) => void,
) {
  const { stage } = controls;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const gl = webgl2On(canvas);

  // The photograph with its stars is shown only near Earth, where it's no
  // larger than the screen, so it's loaded only as large as the screen's
  // longer side. The starless one is loaded in full, since the reader comes
  // much closer to it.
  const screenSize =
    Math.max(screen.width, screen.height) * window.devicePixelRatio;
  const [photograph, starless, stars] = await Promise.all([
    loadTexture(gl, scene.photograph, screenSize),
    loadTexture(gl, scene.starless),
    fetch(scene.stars)
      .then((response) => {
        if (!response.ok) throw new Error(`No stars at ${scene.stars}`);
        return response.arrayBuffer();
      })
      .then(readStars),
  ]);

  const solve = scene.plateSolve;
  const nebula = scene.distance;
  const travel = travelFor(nebula);
  const projection = projectionFor(scene, canvas, travel);
  const vertices = starVertices(stars, projection.place);
  const renderer = createRenderer(gl, {
    photograph,
    starless,
    width: scene.width,
    height: scene.height,
    onPlane: projection.onPlane,
    stars: vertices,
  });
  stage.prepend(canvas);
  fitCanvas(canvas);

  const stop = new AbortController();
  const signal = stop.signal;
  const detailsOf = starDetailsFrom(scene.details);
  // The star the reader has chosen, by its place in the list of stars, or -1.
  let chosen = -1;

  const motion = createMotion(
    { along: 0, x: scene.width / 2, y: scene.height / 2 },
    {
      travel,
      projection,
      onMove() {
        scale.goingTo(motion.wanted.along);
        report();
      },
      onFrame() {
        draw();
        gestures.afterFrame();
      },
    },
  );
  const scale = distanceScale(controls, nebula, travel, {
    onSlide: (along) => motion.travelTo(along),
    signal,
  });
  const finder = starFinder({
    stars,
    vertices,
    solve,
    projection,
    canvas,
    screenPixel: () => window.devicePixelRatio,
    shown: motion.shown,
  });
  const marks = starMarks(controls.marks, {
    stars,
    projection,
    canvas,
    noticeableReach: finder.noticeableReach,
  });
  const panel = starPanel(controls.about, {
    photographed: {
      distance: nebula,
      name: scene.name ?? "the photographed object",
    },
    pointOnStage: (event) => pointOn(canvas, event),
    onClose: () => choose(-1),
    signal,
  });
  const gestures = stageGestures(stage, canvas, {
    motion,
    travel,
    projection,
    finder,
    choose,
    prefetch: detailsOf,
    onTravel: () => panel.showDetails(false),
    signal,
  });
  viewKeys(stage.closest("dialog"), controls.slider, canvas, {
    motion,
    travel,
    projection,
    chosen: () => chosen,
    choose,
    nextStar: (step) => finder.next(chosen, step),
    signal,
  });

  function draw() {
    if (!canvas.width || !canvas.height) return;
    const { fromEarth, eye, aim } = projection.camera(motion.shown);
    const along = motion.shown.along;
    renderer.draw({
      along,
      eye,
      aim,
      tanHalf: projection.halfHeightOfView(),
      pixelsPerPixel: projection.canvasPixelsPerPhotoPixel(),
    });
    scale.showDistance(fromEarth);
    marks.show({ eye, aim, along }, chosen, gestures.hovered);
  }

  // Chooses a star, or with -1 deselects it. The panel describes a star once
  // its details have loaded, or failed to, so its text doesn't change while
  // the reader is reading it.
  function choose(star: number) {
    chosen = star;
    report();
    marks.choose(star);
    if (star < 0) {
      scale.showRange(undefined);
      panel.close();
      return;
    }
    panel.wait();
    const [likely, nearest, farthest] = [
      stars.distance[star],
      stars.nearest[star],
      stars.farthest[star],
    ];
    detailsOf(star).then((details) => {
      if (chosen !== star) return;
      panel.show({
        likely,
        nearest,
        farthest,
        magnitude: stars.magnitude[star] / 1000,
        details,
      });
      keepInView();
    });
    scale.showRange({ nearest, likely, farthest });
    motion.redraw();
  }

  // Moves the reader sideways, as far as the photograph's edges allow, so the
  // chosen star is at least KEEP_CLEAR inside the stage's edges. A star moves
  // across the stage more slowly than the reader the further away it is, so
  // the reader moves further to bring a distant star in.
  function keepInView() {
    if (chosen < 0) return;
    const { wanted } = motion;
    const { eye, aim } = projection.camera(wanted);
    const star = projection.place(
      stars.x[chosen],
      stars.y[chosen],
      stars.distance[chosen],
    );
    const ahead = star[2] - eye[2];
    if (ahead < NEAREST_MARK) return;
    const [x, y] = projection.onStage(star, eye, aim, wanted.along);
    const outside = (at: number, half: number) => {
      const room = Math.max(0, half - KEEP_CLEAR);
      return at > room ? at - room : at < -room ? at + room : 0;
    };
    const [dx, dy] = [
      outside(x, canvas.clientWidth / 2),
      outside(y, canvas.clientHeight / 2),
    ];
    if (!dx && !dy) return;
    const moved =
      projection.photoPixelsPerPixel(wanted.along) *
      (ahead / (nebula - eye[2]));
    motion.go(wanted.along, wanted.x + dx * moved, wanted.y + dy * moved);
  }

  // Reports what the reader is looking at, once they've stopped moving.
  let resting = 0;
  function report() {
    clearTimeout(resting);
    resting = window.setTimeout(() => onRest?.(viewOf()), REST_MS);
  }

  function viewOf(): View {
    const { wanted } = motion;
    const view: View = {};
    const lightYears = Math.round(travel.lightYearsFromEarth(wanted.along));
    if (lightYears >= NEAR_EARTH) {
      const [ra, dec] = pixelToSky(solve, wanted.x, wanted.y);
      view.place = { lightYears, ra, dec };
    }
    if (chosen >= 0) {
      const [ra, dec] = pixelToSky(solve, stars.x[chosen], stars.y[chosen]);
      view.star = { ra, dec };
    }
    return view;
  }

  // Travels to a place, if the view has one, and chooses its star, or none.
  // The travel glides unless `jump` is set.
  function goTo({ place, star }: View, jump = false) {
    if (place) {
      const lightYears = Math.min(
        travel.closest,
        Math.max(0, place.lightYears),
      );
      motion.go(
        travel.alongAt(lightYears),
        ...skyToPixel(solve, place.ra, place.dec),
      );
    } else {
      // A view with no place is at Earth.
      motion.go(0, motion.wanted.x, motion.wanted.y);
    }
    if (jump) motion.jump();
    choose(star ? finder.on(star) : -1);
  }

  const resizes = new ResizeObserver(() => {
    fitCanvas(canvas);
    // A different shape of stage shows more or less of the photograph.
    motion.moveTo(motion.wanted.along, motion.wanted.x, motion.wanted.y);
    keepInView();
    // Resizing the canvas clears it, so it's drawn again before the screen
    // updates. Otherwise it would flash while the panel slides open.
    draw();
  });
  resizes.observe(canvas);

  motion.travelTo(0);
  if (opening) goTo(opening, true);

  return {
    /** Glides to a view's place, or to Earth if it has none, and chooses its star. */
    goTo(view: View) {
      goTo(view);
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
    },
  };
}
