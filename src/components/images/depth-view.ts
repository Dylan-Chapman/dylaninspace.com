/**
 * The 3D view: the photograph placed at the photographed object's
 * distance, with the real stars in front of and behind it, which the reader
 * travels through from Earth. The viewer loads this only when it's opened.
 *
 * Everything is placed as the photograph sees it. Earth is at the origin,
 * looking along z toward the photograph; x and y follow the photograph's
 * pixels, so y points down the photograph. A plate solve is the same
 * projection a pinhole camera makes, so a star at a pixel lies along the ray
 * through that pixel, at its distance, and the view from Earth shows every
 * star exactly where the photograph has it. Distances are in light-years.
 *
 * The reader never turns. They travel toward the photograph and move
 * sideways only as far as keeps the photograph covering the stage, so at
 * Earth they can't move sideways at all, and coming back to Earth always
 * shows the photograph exactly as it was taken.
 */
import {
  readStars,
  pixelToSky,
  skyToPixel,
  NO_COLOR,
  STARS_PER_GROUP,
  type PlateSolve,
  type StarDetails,
} from "@/utils/stars";
import {
  describeStar,
  lookUp,
  measurementsOf,
  nameOf,
  roughly,
  uncertaintyOf,
  LIGHT_YEARS,
  MEASUREMENTS,
} from "./describe-star";
import { pointOn } from "./point-on";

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

export interface Controls {
  /** What the view fills, and where the reader's scrolling and dragging land. */
  stage: HTMLElement;
  /**
   * A range input from 0 at Earth to 1 as close as the reader can come, in
   * even steps of distance. It lies at the start of `scale`, a scale of
   * distance from Earth that runs on past the photograph, and that has the
   * custom properties --reach and --photograph set to how far along it the
   * slider ends and the photograph is, from 0 to 1.
   */
  slider: HTMLInputElement;
  scale: HTMLElement;
  /** Where to say how far from Earth the reader is. */
  distance: HTMLElement;
  /**
   * Where a chosen star is shown. Over the stage, `marks` holds the paths
   * for its ring (data-star-ring) and the dashes of its dashed line and their
   * dark edges (data-star-dashes, data-star-dash-edges, and the same names
   * ending in -behind for the dashes behind the photograph), the tag beside the
   * ring (data-star-tag), and the ring for the star under the mouse
   * (data-star-hover). It has data-chosen while a star is chosen. `about`
   * is the panel that describes it, beside or under the stage, which has
   * data-open while it's open and data-loading while it waits for another
   * star's details. Its summary (data-star-summary) has the kind of star
   * (data-star-kind), a heading (data-star-name) and text (data-star-text),
   * at the top of an area that scrolls (data-star-scroll). Above that area,
   * a bar (data-star-handle) lets the reader drag the panel taller or
   * shorter where it's under the stage, and below the summary, a faded
   * glimpse of the details (data-star-peek) shows them when tapped. Its
   * details (data-star-details) say how well the distance is known
   * (data-star-certainty), then a section for each source (data-star-source
   * set to "gaia" or "simbad") with a row for each measurement
   * (data-star-measurement set to its name, with its value in
   * data-star-value) and a link to look the star up (data-star-look-up).
   * Another button deselects the star (data-star-deselect). `range` lies
   * along the scale, with a band for where the star probably is
   * (data-star-band) and a ring at its most likely distance
   * (data-star-likely).
   */
  marks: HTMLElement;
  about: HTMLElement;
  range: HTMLElement;
}

// How close the reader can come: the photograph is shown at most this many
// times larger than from Earth, which for the Rosette is about 380
// light-years from it. Much closer and it turns to blur.
const MOST_MAGNIFIED = 12;
// How travel is paced. Each step brings the photograph a share of the way
// closer and takes the reader a share further from Earth, so travel is slow
// near Earth, where the nearest stars are, as well as near the photograph.
// Paced by the photograph alone, the first turn of the wheel would pass every
// star within about 300 light-years of the Rosette's 4,600 at once. Distance
// from Earth is counted from this share of the way behind Earth, so that
// leaving Earth doesn't take forever.
const BEHIND_EARTH = 0.2;
// How far one pixel of scrolling travels, in the natural logarithm of those
// shares: near the photograph, one turn of a mouse wheel brings it about 6%
// closer, and near Earth it moves the reader about 50 light-years for the
// Rosette. Slow enough that stars pass one by one, which shows how far apart
// they are.
const ZOOM_PER_PIXEL = 0.00065;
// A pinch on a trackpad arrives as scrolling with the Control key held, in
// much smaller steps than a mouse wheel, so it travels this many times as far
// per pixel.
const TRACKPAD_PINCH = 5;
// How many pixels of scrolling a line counts as, for browsers that scroll by
// lines.
const PIXELS_PER_LINE = 16;
// Which stars keep up with the pointer when dragging: those ahead of the
// reader by this share of the distance from Earth to the photograph. Nearer
// stars pass faster than the pointer, and the photograph more slowly. As the
// reader comes closer, these stars are a larger part of the way that's left,
// so the photograph moves faster, until it keeps up with the pointer itself.
const KEEPING_UP = 0.05;
// How far a pinch travels each time the fingers spread twice as far apart,
// as a share of the distance from Earth to the photograph. Near the
// photograph, it travels less, so that the photograph grows at most
// PINCH_GROWTH times. Bringing the fingers back together by as much travels
// back as far, and the whole way takes a dozen or two pinches.
const PINCH_TRAVEL = 0.05;
const PINCH_GROWTH = 1.3;
// How far one press of a key travels, measured as for scrolling, and moves
// the photograph across the stage, as a share of the stage.
const KEY_ZOOM = 0.1;
const KEY_PAN = 0.1;
// How much of the way the fade from the photograph to the drawn stars takes.
const FADE = 0.025;
// How quickly the view catches up with the reader's scrolling and follows a
// finger, in milliseconds. Travel glides for a while after each turn of the
// wheel, rather than jumping.
const EASE_MS = 400;
const FOLLOW_MS = 30;
// After a drag or pinch, the view keeps moving at the speed the fingers left
// it and slows to a stop over about COAST_MS, as a page does when it's
// flicked. Its speed is measured over the last SPEED_MS of the movement, and
// fingers that were held still for STILL_MS before lifting leave it still.
const COAST_MS = 300;
const SPEED_MS = 100;
const STILL_MS = 60;
// How long the reader has to stop moving, in milliseconds, before the view
// reports where they are. The glide itself takes several seconds to finish.
const REST_MS = 300;
// How long to wait for a group of star details, in milliseconds, before
// describing a chosen star without them.
const DETAILS_MS = 4000;

// How the processed photograph shows a star, measured on the Rosette: a
// narrow core with a faint wide halo, in pixels of the photograph, and how
// bright a star must be to fill its core. Shown smaller than its actual size,
// as it is from Earth, a star is mostly its total light, so these match each
// star's total light on the photograph rather than its brightest pixel.
const CORE = 1.7;
const HALO = 5.7;
const HALO_SHARE = 0.1;
const FULL_MAGNITUDE = 12.7;
// The photograph's stretch compresses brightness: a star one magnitude
// brighter shows about 1.7 times the light, not 2.5 times. A star the reader
// comes closer to brightens by the true amount, though, so that passing a
// star close by is as striking as it would be.
const STRETCH = 0.59;
// The narrowest a star is drawn, in pixels of the screen, so that it doesn't
// flicker as it moves between pixels.
const SMALLEST = 0.6;
// A star the reader comes closer to also swells into a glow whose light
// fades slowly, as scattered light does around a bright star in a
// photograph, so that passing it feels like passing something. The glow
// comes only from coming closer: from Earth there's none, and the stars
// match the photograph. It's measured in pixels of the screen rather than of
// the photograph, so it's as large on a phone as on a wide screen. GLOW is
// how wide its middle is, GLOW_SHARE how bright it is next to the core for
// the light the star has gained, and GLOW_FALLOFF how quickly it fades: its
// light at r pixels out is (1 + r² / GLOW²) to the power of -GLOW_FALLOFF.
// The stars the reader passes closest grow 20 to 50 pixels across before
// they leave the stage.
const GLOW = 2;
const GLOW_SHARE = 0.003;
const GLOW_FALLOFF = 1;

// Closer to Earth than this, in light-years, the reader counts as at Earth.
const NEAR_EARTH = 5;

// A pointer that moves less than this many pixels between pressing and
// letting go is a click or a tap, which chooses a star, not a drag.
const TAP = 6;
// Under the stage, the star panel grows to at most this much of the window's
// height, so the stage keeps room to show the star.
const TALL = 0.5;
// Under the stage, the summary alone leaves this many pixels of the details
// showing below it, faded out, as a sign there's more.
const PEEK = 28;
// Letting go of the panel's bar after dragging it below this much of the
// summary's height closes the panel.
const CLOSE_BELOW = 0.6;
// How far from a star, in pixels, beyond the edge of its light, a click or a
// finger can be and still choose it. Only stars drawn at least as bright as
// NOTICEABLE, from 0 to 1, can be chosen, and the edge of a star's light is
// where it becomes fainter than that. Fainter stars are hard to see, and in
// a field as crowded as the Milky Way they would leave no empty sky to drag
// from.
const CLICK_REACH = 4;
const TOUCH_REACH = 22;
const NOTICEABLE = 0.1;
// The ring around a chosen star: how far it is from the star at least, and
// how much further out than the star's light, in pixels. The tag with the
// star's distance is this far out from the ring. The ring goes around the
// part of the star's light that's brighter than NOTICEABLE, which is also the
// part a click or tap chooses it by, since a star's faintest light can't be
// seen against the nebula.
const RING = 6;
const RING_GAP = 3;
const LEADER = 12;
// How far inside the stage's edges the view keeps a chosen star, in pixels,
// when the panel about it takes room from the stage.
const KEEP_CLEAR = 48;
// Points nearer the reader than this, in light-years, aren't marked.
const NEAREST_MARK = 0.5;
// The dashed line for where a chosen star probably is: how many dashes it
// has, how much of each dash's share of the line it covers, leaving the rest
// as a gap, how wide a dash is at the star's distance, at least and at most,
// in pixels, and how much further its dark edge reaches.
const DASHES = 16;
const DASH_SHARE = 0.55;
const DASH_WIDTH = 2.1;
const NARROWEST_DASH = 1.1;
const WIDEST_DASH = 6.4;
const DASH_EDGE = 1.75;
// The scale under the slider is even in distance, and the photograph is this
// far along it, so it runs on a little way past the photograph. A star's
// range that goes on past the scale's end is at least this share of it long,
// so it still shows as a short band fading out toward that end. Every other
// range is drawn at its true length, and one too short to see lies under the
// star's ring.
const PHOTOGRAPH_ON_SCALE = 0.8;
const SHORTEST_RANGE = 0.04;
// On the scale, the part of a star's range behind the photograph is drawn
// this strongly, as faint as the dashes behind it are over the photograph.
const BEHIND = 0.35;

const RADIANS_PER_DEGREE = Math.PI / 180;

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
  const {
    stage,
    slider,
    scale,
    distance: label,
    marks,
    about,
    range,
  } = controls;
  const part = <T extends Element = HTMLElement>(
    within: Element,
    name: string,
  ) => within.querySelector<T>(`[data-star-${name}]`)!;
  const dashes = part(marks, "dashes");
  const dashEdges = part(marks, "dash-edges");
  const dashesBehind = part(marks, "dashes-behind");
  const dashEdgesBehind = part(marks, "dash-edges-behind");
  const rings = marks.querySelectorAll("[data-star-ring]");
  const hoverRings = marks.querySelectorAll("[data-star-hover]");
  const tag = part(marks, "tag");
  // Under the stage, the panel is either as tall as its summary, with a
  // glimpse of the details below it, or tall enough for its details too, up
  // to TALL of the window, and data-more says which. Beside the stage it's
  // always as tall as the stage, and its height here changes nothing.
  const scroll = part(about, "scroll");
  const summary = part(about, "summary");
  const heightOf = (showing: boolean) =>
    showing
      ? Math.min(scroll.scrollHeight, innerHeight * TALL)
      : Math.min(summary.offsetHeight + PEEK, scroll.scrollHeight);
  const fitPanel = () =>
    about.style.setProperty(
      "--panel-height",
      `${heightOf(about.hasAttribute("data-more"))}px`,
    );
  const showDetails = (showing: boolean) => {
    if (about.hasAttribute("data-more") === showing) return;
    about.toggleAttribute("data-more", showing);
    if (!showing) scroll.scrollTop = 0;
    fitPanel();
  };
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) {
    // Named so the viewer shows this message to the reader as it is.
    const unsupported = new Error("This browser can’t show the 3D view.");
    unsupported.name = "UnsupportedError";
    throw unsupported;
  }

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
  const { width, height } = scene;
  const nebula = scene.distance;
  // How much sky one pixel of the photograph spans, in radians.
  const pixel =
    Math.sqrt(Math.abs(solve.CD1_1 * solve.CD2_2 - solve.CD1_2 * solve.CD2_1)) *
    RADIANS_PER_DEGREE;
  // Where a pixel of the photograph lies at a distance.
  const place = (x: number, y: number, distance: number) => {
    const dx = (x - solve.CRPIX1) * pixel;
    const dy = (y - solve.CRPIX2) * pixel;
    const length = Math.hypot(dx, dy, 1);
    return [
      (dx / length) * distance,
      (dy / length) * distance,
      distance / length,
    ];
  };

  // The photograph, flat, at the object's distance.
  const corners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ];
  // A flat plane at the object's distance is what the plate solve maps
  // evenly onto pixels, so the photograph's corners are a rectangle there.
  const onPlane = (x: number, y: number) => [
    (x - solve.CRPIX1) * pixel * nebula,
    (y - solve.CRPIX2) * pixel * nebula,
    nebula,
  ];
  const photoVertices = new Float32Array(
    corners.flatMap(([x, y]) => [...onPlane(x, y), x / width, y / height]),
  );
  const middle = onPlane(width / 2, height / 2);

  const starVertices = new Float32Array(stars.count * 7);
  for (let i = 0; i < stars.count; i++) {
    const [r, g, b] = tint(stars.color[i]);
    starVertices.set(
      [
        ...place(stars.x[i], stars.y[i], stars.distance[i]),
        stars.magnitude[i] / 1000,
        r,
        g,
        b,
      ],
      i * 7,
    );
  }

  const photoProgram = program(gl, PHOTO_VERTEX, PHOTO_FRAGMENT);
  const starProgram = program(gl, STAR_VERTEX, STAR_FRAGMENT);
  const photoShape = shape(gl, photoProgram.program, photoVertices, [
    ["position", 3],
    ["corner", 2],
  ]);
  const starShape = shape(gl, starProgram.program, starVertices, [
    ["position", 3],
    ["magnitude", 1],
    ["tint", 3],
  ]);
  const largestPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  stage.prepend(canvas);
  // Sizes the canvas's pixels to match the screen's.
  const fitCanvas = () => {
    const ratio = window.devicePixelRatio;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
  };
  fitCanvas();

  // Where the reader is: how far along the way (0 at Earth, 1 as close as
  // they can come); which point of the photograph is in the middle of the
  // stage, in the photograph's pixels. The view eases toward `wanted`.
  const wanted = {
    along: 0,
    x: width / 2,
    y: height / 2,
  };
  const shown = { ...wanted };
  // The pointers pressed on the stage, by id, where they are now.
  const pointers = new Map<number, { x: number; y: number }>();
  // Where the view was during the last moments of a drag or pinch, for
  // measuring how fast it was moving.
  const recent: { time: number; pinches: number; x: number; y: number }[] = [];
  // How fast the view keeps moving on its own after a drag or pinch, in
  // pinches, counted as pinching counts them, and pixels of the photograph
  // per millisecond.
  let coast: { pinches: number; x: number; y: number } | undefined;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // From Earth, the photograph fits the stage, as the plain viewer shows it.
  const halfHeightOfView = () => {
    const aspect = canvas.width / canvas.height;
    return Math.max((height / 2) * pixel, ((width / 2) * pixel) / aspect);
  };
  // How far along the way the reader is, from 0 at Earth to 1 as close as
  // they can come, follows the pace of travel: the logarithm of how far they
  // are from a point behind Earth over how far they are from the photograph.
  const behind = BEHIND_EARTH * nebula;
  const closest = nebula * (1 - 1 / MOST_MAGNIFIED);
  const pace = (lightYears: number) =>
    Math.log((lightYears + behind) / (nebula - lightYears));
  const wholeWay = pace(closest) - pace(0);
  const lightYearsFromEarth = (along: number) => {
    const ratio = Math.exp(pace(0) + along * wholeWay);
    return (nebula * ratio - behind) / (1 + ratio);
  };
  const alongAt = (lightYears: number) =>
    (pace(Math.min(closest, Math.max(0, lightYears))) - pace(0)) / wholeWay;
  // How far from Earth the end of the scale under the slider is.
  const furthest = nebula / PHOTOGRAPH_ON_SCALE;
  scale.style.setProperty("--reach", String(closest / furthest));
  scale.style.setProperty("--photograph", String(PHOTOGRAPH_ON_SCALE));
  // How far ahead of the reader, in light-years, are the things that dragging
  // moves sideways as far as the pointer moves. Near the photograph, that's
  // the photograph itself.
  const keepingUp = (along: number) =>
    Math.min(KEEPING_UP * nebula, nebula - lightYearsFromEarth(along));
  // How many times the fingers have to spread twice as far apart to travel
  // from Earth to a distance, and the distance that many pinches travel to.
  // Pinches travel a steady distance until the photograph would grow more
  // than PINCH_GROWTH times, and from there on they make it grow by that much.
  const steadily = PINCH_TRAVEL * nebula;
  const growing = Math.log(PINCH_GROWTH);
  const slowFrom = nebula - steadily / growing;
  const pinchesTo = (lightYears: number) =>
    lightYears <= slowFrom
      ? lightYears / steadily
      : slowFrom / steadily +
        Math.log((nebula - slowFrom) / (nebula - lightYears)) / growing;
  const pinchedTo = (pinches: number) =>
    pinches <= slowFrom / steadily
      ? pinches * steadily
      : nebula -
        (nebula - slowFrom) *
          Math.exp(-(pinches - slowFrom / steadily) * growing);
  // How fast the photograph moves when dragging, as a share of the pointer's
  // speed. Seen from the side, things pass more slowly the further away they
  // are, so this is how far ahead the stars that keep up are, as a share of
  // the distance left to the photograph.
  const dragSpeed = (along: number) =>
    keepingUp(along) / (nebula - lightYearsFromEarth(along));
  // How many of the photograph's pixels one pixel of the stage spans. The
  // photograph grows by the same factor that the distance left to it shrinks.
  const photoPixelsPerPixel = (along: number) =>
    (2 * halfHeightOfView()) /
    pixel /
    canvas.clientHeight /
    (nebula / (nebula - lightYearsFromEarth(along)));

  // Keeps the middle of the view far enough from the photograph's edges that
  // the photograph covers the stage. Across a direction where the photograph
  // is smaller than the stage, it stays centered.
  function within(along: number, x: number, y: number): [number, number] {
    const scale = photoPixelsPerPixel(along);
    const fit = (at: number, half: number, size: number) =>
      half >= size / 2 ? size / 2 : Math.min(size - half, Math.max(half, at));
    return [
      fit(x, (canvas.clientWidth / 2) * scale, width),
      fit(y, (canvas.clientHeight / 2) * scale, height),
    ];
  }

  // Where the reader is as the view is shown now, or as `view` would show
  // it: their eye, and the point of the photograph's plane in the middle of
  // the view.
  function camera(view = shown) {
    const fromEarth = lightYearsFromEarth(view.along);
    // While travel eases, the middle of the view can briefly be nearer an
    // edge than the distance allows, so it's kept inside here too.
    const [x, y] = within(view.along, view.x, view.y);
    const aim = onPlane(x, y);
    // The reader moves sideways with the middle of the view. Travel alone
    // follows the line from Earth to the middle of the photograph, so the
    // reader's offset from that line is how far the middle of the view is
    // from the middle of the photograph.
    const share = fromEarth / nebula;
    const eye = [
      aim[0] - middle[0] * (1 - share),
      aim[1] - middle[1] * (1 - share),
      fromEarth,
    ];
    return { fromEarth, eye, aim };
  }

  // Where a point ahead of the reader appears on the stage, in pixels from
  // its middle. The photograph's plane is shown at a known scale, so the
  // point is followed along the line from the eye to where it meets the plane.
  function onStage(
    point: ArrayLike<number>,
    eye: number[],
    aim: number[],
    along = shown.along,
  ) {
    const scale = photoPixelsPerPixel(along) * pixel * nebula;
    const out = (nebula - eye[2]) / (point[2] - eye[2]);
    return [0, 1].map(
      (axis) =>
        (eye[axis] + (point[axis] - eye[axis]) * out - aim[axis]) / scale,
    );
  }

  // How far a star's light reaches on the stage, in pixels, as the star
  // shader draws it once the drawn stars have faded in: out to where it's
  // fainter than `faintest`, from 0 to 1, or 0 if even its middle is. The
  // shader can't report it, so this repeats its sums.
  function reachOf(star: number, eye: number[], faintest = 0.5 / 255) {
    const edge = Math.max(faintest, 1 / 255);
    const at = starVertices.subarray(star * 7, star * 7 + 3);
    const fromEye = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
    const closer = Math.hypot(...at) / fromEye;
    const brightness =
      10 ** (-0.4 * STRETCH * (starVertices[star * 7 + 3] - FULL_MAGNITUDE)) *
      closer ** 2;
    const pixelsPerPixel = (canvas.height / 2 / halfHeightOfView()) * pixel;
    const gained = Math.max(1 - 1 / closer ** 2, 0);
    let reach = 0;
    let light = 0;
    for (const [wanted, share, falloff] of [
      [CORE * pixelsPerPixel, 1 - HALO_SHARE, 0],
      [HALO * pixelsPerPixel, HALO_SHARE, 0],
      [GLOW * window.devicePixelRatio, GLOW_SHARE * gained, GLOW_FALLOFF],
    ]) {
      const drawn = Math.max(wanted, SMALLEST);
      const peak = Math.min(brightness * share * (wanted / drawn) ** 2, 1e5);
      const over = Math.max(peak / edge, 1);
      light += peak;
      reach = Math.max(
        reach,
        drawn *
          (falloff
            ? Math.sqrt(over ** (1 / falloff) - 1)
            : Math.sqrt(2 * Math.log(over))),
      );
    }
    return light < faintest ? 0 : reach / window.devicePixelRatio;
  }

  function draw() {
    if (!canvas.width || !canvas.height) return;
    const { fromEarth, eye, aim } = camera();
    const tanHalf = halfHeightOfView();
    const viewProjection = multiply(
      perspective(tanHalf, canvas.width / canvas.height, eye, aim),
      view(eye),
    );
    const fade = smoothstep(Math.min(1, shown.along / FADE));

    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);

    gl!.disable(gl!.BLEND);
    gl!.useProgram(photoProgram.program);
    gl!.uniformMatrix4fv(
      photoProgram.uniforms("viewProjection"),
      false,
      viewProjection,
    );
    gl!.uniform1f(photoProgram.uniforms("fade"), fade);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, photograph);
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, starless);
    gl!.uniform1i(photoProgram.uniforms("photograph"), 0);
    gl!.uniform1i(photoProgram.uniforms("starless"), 1);
    gl!.bindVertexArray(photoShape);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);

    if (fade > 0) {
      gl!.enable(gl!.BLEND);
      // Each star brightens what's behind it by its share of the room left
      // before white, as the measured stars on the photograph do.
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_COLOR);
      gl!.useProgram(starProgram.program);
      gl!.uniformMatrix4fv(
        starProgram.uniforms("viewProjection"),
        false,
        viewProjection,
      );
      gl!.uniform3fv(starProgram.uniforms("eye"), eye);
      gl!.uniform1f(starProgram.uniforms("fade"), fade);
      gl!.uniform1f(
        starProgram.uniforms("pixelsPerPixel"),
        (canvas.height / 2 / tanHalf) * pixel,
      );
      gl!.uniform1f(
        starProgram.uniforms("screenPixel"),
        window.devicePixelRatio,
      );
      gl!.uniform1f(starProgram.uniforms("largestPoint"), largestPoint);
      gl!.bindVertexArray(starShape);
      gl!.drawArrays(gl!.POINTS, 0, stars.count);
    }

    label.textContent =
      fromEarth < NEAR_EARTH
        ? "You’re at Earth"
        : `You’re ${roughly(fromEarth)} ${LIGHT_YEARS} from Earth`;
    slider.setAttribute("aria-valuetext", label.textContent);
    mark(eye, aim);
  }

  // The star the reader has chosen, by its place in the list of stars, or -1.
  let chosen = -1;

  // The star drawn at a point of the stage, given as `fromMiddle` gives it,
  // or -1. Stars are compared by how far the point is from the edge of their
  // light, so a click on a bright star chooses it even when a star too faint
  // to notice is drawn nearer the point.
  function starAt(point: number[], reach: number) {
    const { eye, aim } = camera();
    let found = -1;
    let best = reach;
    // The same sums as onStage, written out, because this runs for every
    // star each time the mouse moves.
    const scale = photoPixelsPerPixel(shown.along) * pixel * nebula;
    for (let star = 0; star < stars.count; star++) {
      const at = star * 7;
      const ahead = starVertices[at + 2] - eye[2];
      if (ahead < NEAREST_MARK) continue;
      const out = (nebula - eye[2]) / ahead;
      const x = (eye[0] + (starVertices[at] - eye[0]) * out - aim[0]) / scale;
      const y =
        (eye[1] + (starVertices[at + 1] - eye[1]) * out - aim[1]) / scale;
      const off = Math.hypot(x - point[0], y - point[1]);
      if (off > reach + 50) continue;
      const light = reachOf(star, eye, NOTICEABLE);
      if (light && off - light < best) [found, best] = [star, off - light];
    }
    return found;
  }

  // For choosing stars with the keyboard: the next noticeable star on the
  // stage that's fainter than the chosen one, or with `step` -1 brighter,
  // since the stars are stored brightest first. Past the last one, -1
  // deselects, so the next press starts again from the brightest.
  function nextStar(step: 1 | -1) {
    const { eye, aim } = camera();
    const [halfWidth, halfHeight] = [
      canvas.clientWidth / 2,
      canvas.clientHeight / 2,
    ];
    const first = chosen >= 0 ? chosen + step : step > 0 ? 0 : stars.count - 1;
    for (let star = first; star >= 0 && star < stars.count; star += step) {
      const at = starVertices.subarray(star * 7, star * 7 + 3);
      if (at[2] - eye[2] < NEAREST_MARK) continue;
      const [x, y] = onStage(at, eye, aim);
      if (
        Math.abs(x) < halfWidth &&
        Math.abs(y) < halfHeight &&
        reachOf(star, eye, NOTICEABLE)
      )
        return star;
    }
    return -1;
  }

  // Each group of star details, fetched the first time the reader points at
  // or chooses a star in it. A group that fails to load, or takes too long, is
  // asked for again the next time.
  const groups = new Map<number, Promise<StarDetails[] | undefined>>();
  async function detailsOf(star: number): Promise<StarDetails | undefined> {
    if (!scene.details) return undefined;
    const group = Math.floor(star / STARS_PER_GROUP);
    let fetched = groups.get(group);
    if (!fetched) {
      fetched = fetch(`${scene.details}/${group}.json`, {
        signal: AbortSignal.timeout(DETAILS_MS),
      })
        .then((response) => (response.ok ? response.json() : undefined))
        .catch(() => undefined);
      groups.set(group, fetched);
      fetched.then((list) => list || groups.delete(group));
    }
    return (await fetched)?.[star % STARS_PER_GROUP];
  }

  // Chooses a star, or with -1 deselects it, and describes it. The panel
  // describes a star once its details have loaded, or failed to, so its text
  // doesn't change while the reader is reading it. Choosing another star
  // fades the panel until then, rather than hiding it, so the stage doesn't
  // change size. The panel stays as tall as it was, so a reader looking at
  // stars' details one after another doesn't have to keep showing them; only
  // closing it starts the next star at its summary.
  function choose(star: number) {
    chosen = star;
    report();
    marks.toggleAttribute("data-chosen", star >= 0);
    range.hidden = star < 0;
    if (star < 0) {
      // Hiding the panel while focus is in it would leave the focus outside
      // the viewer, where its keys don't work, so the viewer takes it back.
      if (about.contains(document.activeElement))
        stage.closest("dialog")?.focus();
      about.removeAttribute("data-open");
      showDetails(false);
      return;
    }
    about.setAttribute("data-loading", "");
    scroll.scrollTop = 0;
    const [likely, nearest, farthest] = [
      stars.distance[star],
      stars.nearest[star],
      stars.farthest[star],
    ];
    tag.textContent = `${roughly(likely, uncertaintyOf({ nearest, farthest }))} ly`;
    detailsOf(star).then((details) => {
      if (chosen !== star) return;
      describe({
        likely,
        nearest,
        farthest,
        magnitude: stars.magnitude[star] / 1000,
        details,
      });
      about.removeAttribute("data-loading");
      fitPanel();
      about.setAttribute("data-open", "");
      keepInView();
    });
    // On the scale, the band is faint behind the photograph, as the dashed
    // line is over it. A band that goes on past the scale's end fades out
    // toward it.
    const band = part(range, "band");
    const pastEnd = farthest > furthest;
    const end = Math.min(farthest / furthest, 1);
    const start = pastEnd
      ? Math.min(nearest / furthest, end - SHORTEST_RANGE)
      : nearest / furthest;
    band.style.left = `${start * 100}%`;
    band.style.right = `${(1 - end) * 100}%`;
    const behind = Math.max(
      0,
      (PHOTOGRAPH_ON_SCALE - start) / (end - start || 1),
    );
    const faint = `rgb(0 0 0 / ${BEHIND})`;
    const stops = [`#000 ${behind * 100}%`, `${faint} ${behind * 100}%`];
    if (pastEnd)
      stops.push(`${faint} ${Math.max(behind, 0.6) * 100}%`, "transparent");
    band.style.maskImage = `linear-gradient(to right, ${stops.join(", ")})`;
    const ring = part(range, "likely");
    ring.hidden = likely > furthest;
    ring.style.left = `${(likely / furthest) * 100}%`;
    redraw();
  }

  // Moves the reader sideways, as far as the photograph's edges allow, so the
  // chosen star is at least KEEP_CLEAR inside the stage's edges. A star moves
  // across the stage more slowly than the reader the further away it is, so
  // the reader moves further to bring a distant star in.
  function keepInView() {
    if (chosen < 0) return;
    const { eye, aim } = camera(wanted);
    const star = place(
      stars.x[chosen],
      stars.y[chosen],
      stars.distance[chosen],
    );
    const ahead = star[2] - eye[2];
    if (ahead < NEAREST_MARK) return;
    const [x, y] = onStage(star, eye, aim, wanted.along);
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
      photoPixelsPerPixel(wanted.along) * (ahead / (nebula - eye[2]));
    go(wanted.along, wanted.x + dx * moved, wanted.y + dy * moved);
  }

  function describe(star: Parameters<typeof describeStar>[0]) {
    const { kind, where, notable, certainty } = describeStar(star, {
      distance: nebula,
      name: scene.name ?? "the photographed object",
    });
    part(about, "kind").hidden = !kind;
    part(about, "kind").textContent = kind ?? "";
    part(about, "name").textContent = nameOf(star.details) ?? "This star";
    part(about, "text").textContent = notable ? `${where} ${notable}` : where;
    part(about, "certainty").textContent = certainty;
    const measurements = measurementsOf(star);
    const links = star.details && lookUp(star.details);
    for (const source of ["gaia", "simbad"] as const) {
      const section = about.querySelector<HTMLElement>(
        `[data-star-source="${source}"]`,
      )!;
      section.hidden = !links?.[source];
      part<HTMLAnchorElement>(section, "look-up").href = links?.[source] ?? "";
      for (const [name] of MEASUREMENTS[source]) {
        const row = section.querySelector<HTMLElement>(
          `[data-star-measurement="${name}"]`,
        )!;
        row.hidden = measurements[name] === undefined;
        part(row, "value").textContent = measurements[name] ?? "";
      }
    }
  }

  // Where a point on the line from Earth through a star is on the stage, in
  // pixels from its top-left corner, given its distance from Earth, and how
  // far ahead of the reader it is, in light-years. Only a point ahead of the
  // reader has a place on the stage.
  function onLine(
    star: number,
    lightYears: number,
    eye: number[],
    aim: number[],
  ) {
    const point = place(stars.x[star], stars.y[star], lightYears);
    const ahead = point[2] - eye[2];
    if (ahead < NEAREST_MARK) return { x: NaN, y: NaN, ahead };
    const [x, y] = onStage(point, eye, aim);
    return {
      x: x + canvas.clientWidth / 2,
      y: y + canvas.clientHeight / 2,
      ahead,
    };
  }

  // How far a ring around a star is from it, in pixels.
  const ringAround = (star: number, eye: number[]) =>
    Math.max(RING, reachOf(star, eye, NOTICEABLE) + RING_GAP);

  // Moves the chosen star's marks, and the ring around the star a click
  // would choose, to where they are on the stage.
  function mark(eye: number[], aim: number[]) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    let hoverPath = "";
    if (hovered >= 0 && hovered !== chosen) {
      const { x, y, ahead } = onLine(
        hovered,
        stars.distance[hovered],
        eye,
        aim,
      );
      if (ahead >= NEAREST_MARK)
        hoverPath = circle(x, y, ringAround(hovered, eye));
    }
    hoverRings.forEach((ring) => ring.setAttribute("d", hoverPath));
    if (chosen < 0) return;

    const star = onLine(chosen, stars.distance[chosen], eye, aim);
    const seen = star.ahead >= NEAREST_MARK;
    const ring = seen ? ringAround(chosen, eye) : 0;

    // The dashed line. Each dash and the gap after it cover the same number
    // of light-years, so further dashes are shorter and closer together, like
    // the markings down the middle of a road. Each dash also narrows the
    // further it is from the reader. From far away perspective barely
    // changes their width, so the dashes also narrow from the near end to the
    // far end, which shows which way the line runs even then. Dashes that
    // reach into the ring, or lie wholly off the stage, are left out. Close
    // up, one dash can be long enough to cross the whole ring or stage, so
    // both are judged by the dash, not by its ends.
    const [nearest, farthest] = [stars.nearest[chosen], stars.farthest[chosen]];
    const pointAt = (share: number) => {
      const point = onLine(
        chosen,
        nearest + (farthest - nearest) * share,
        eye,
        aim,
      );
      const width =
        DASH_WIDTH *
        (1.4 - 0.8 * share) *
        (seen ? star.ahead / point.ahead : 1);
      const half = Math.min(WIDEST_DASH, Math.max(NARROWEST_DASH, width)) / 2;
      return { ...point, half };
    };
    type Point = { x: number; y: number };
    const offStage = (from: Point, to: Point, margin: number) =>
      Math.max(from.x, to.x) < -margin ||
      Math.min(from.x, to.x) > w + margin ||
      Math.max(from.y, to.y) < -margin ||
      Math.min(from.y, to.y) > h + margin;
    const intoRing = (from: Point, to: Point, margin: number) => {
      if (!seen) return false;
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      const along =
        ((star.x - from.x) * dx + (star.y - from.y) * dy) /
        (dx * dx + dy * dy || 1);
      const t = Math.min(1, Math.max(0, along));
      const [x, y] = [from.x + t * dx, from.y + t * dy];
      return Math.hypot(x - star.x, y - star.y) < ring + margin;
    };
    // The part of the line further away than the photographed object lies
    // behind the photograph, and is drawn fainter, so the photograph shows
    // through it. A dash that crosses the photograph is split where it does.
    const paths = { front: ["", ""], behind: ["", ""] };
    const addDash = (start: number, end: number, side: "front" | "behind") => {
      if (end <= start) return;
      const [from, to] = [pointAt(start), pointAt(end)];
      if (from.ahead < NEAREST_MARK || to.ahead < NEAREST_MARK) return;
      const margin = Math.max(from.half, to.half) + DASH_EDGE;
      if (offStage(from, to, margin) || intoRing(from, to, margin)) return;
      paths[side][0] += dash(from, to, from.half, to.half, 0);
      paths[side][1] += dash(
        from,
        to,
        from.half + DASH_EDGE,
        to.half + DASH_EDGE,
        DASH_EDGE,
      );
    };
    const through = (nebula - nearest) / (farthest - nearest || 1);
    for (let i = 0; i < DASHES; i++) {
      const [start, end] = [i / DASHES, (i + DASH_SHARE) / DASHES];
      addDash(start, Math.min(end, through), "front");
      addDash(Math.max(start, through), end, "behind");
    }
    dashes.setAttribute("d", paths.front[0]);
    dashEdges.setAttribute("d", paths.front[1]);
    dashesBehind.setAttribute("d", paths.behind[0]);
    dashEdgesBehind.setAttribute("d", paths.behind[1]);

    // The ring, and a short line out to the tag. The tag goes up and to the
    // right if it can, but stays on the stage and keeps clear of the dashed
    // line.
    tag.hidden = !seen;
    if (!seen) {
      rings.forEach((r) => r.setAttribute("d", ""));
      return;
    }
    // Which way the line runs on the stage, from the star to its far end.
    const far = onLine(chosen, farthest, eye, aim);
    const length = Math.hypot(far.x - star.x, far.y - star.y) || Infinity;
    const toward = [(far.x - star.x) / length, (far.y - star.y) / length];
    const out = ring + LEADER;
    const [right, up] = [
      [1, -1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]
      .map(([right, up]) => {
        const x = star.x + right * (out + tag.offsetWidth);
        const y = star.y + up * (out + tag.offsetHeight);
        const fits = x > 0 && x < w && y > 0 && y < h;
        const along = Math.abs(
          (right * toward[0] + up * toward[1]) * Math.SQRT1_2,
        );
        return { side: [right, up], worse: (fits ? 0 : 2) + along };
      })
      .reduce((best, next) =>
        next.worse < best.worse - 0.1 ? next : best,
      ).side;
    const corner = (out: number) => [
      star.x + right * out * Math.SQRT1_2,
      star.y + up * out * Math.SQRT1_2,
    ];
    const [fromX, fromY] = corner(ring);
    const [toX, toY] = corner(ring + LEADER);
    const ringPath =
      circle(star.x, star.y, ring) + `M${fromX} ${fromY}L${toX} ${toY}`;
    rings.forEach((r) => r.setAttribute("d", ringPath));
    tag.style.transform = `translate(${right > 0 ? toX : toX - tag.offsetWidth}px, ${up < 0 ? toY - tag.offsetHeight : toY}px)`;
  }

  // The star a click would choose, while a mouse is over the stage with no
  // button pressed, or -1. Over one, the cursor becomes a crosshair, which
  // shows exactly where a click lands without covering the star as the hand
  // does.
  let hovered = -1;
  let pointedAt: { x: number; y: number } | undefined;
  let looking = 0;
  function lookUnder() {
    looking = 0;
    const star =
      pointedAt && pointers.size === 0
        ? starAt(fromMiddle(pointedAt), CLICK_REACH)
        : -1;
    if (star === hovered) return;
    hovered = star;
    if (star >= 0) detailsOf(star);
    stage.style.cursor = star >= 0 ? "crosshair" : "";
    redraw();
  }
  // Looks again for the star under the mouse, at most once a frame, after it
  // moves or the view moves under it.
  const lookAgain = () => {
    if (!looking) looking = requestAnimationFrame(lookUnder);
  };
  const hover = (point?: { x: number; y: number }) => {
    pointedAt = point && { x: point.x, y: point.y };
    lookAgain();
  };

  // Draw only while something is moving, so a still view costs nothing.
  let frame = 0;
  let last = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = last ? Math.min(now - last, 100) : 16;
    last = now;
    const instant = reducedMotion.matches;
    if (coast) {
      const lightYears = pinchedTo(
        pinchesTo(lightYearsFromEarth(wanted.along)) + coast.pinches * elapsed,
      );
      const x = wanted.x + coast.x * elapsed;
      const y = wanted.y + coast.y * elapsed;
      moveTo(alongAt(lightYears), x, y);
      // It stops moving in a direction the view can't go any further.
      if (lightYears <= 0 || lightYears >= closest) coast.pinches = 0;
      if (wanted.x !== x) coast.x = 0;
      if (wanted.y !== y) coast.y = 0;
      const slowing = Math.exp(-elapsed / COAST_MS);
      coast.pinches *= slowing;
      coast.x *= slowing;
      coast.y *= slowing;
      // Once the rest of the movement would be too little to see, it stops.
      const pinchesLeft = Math.abs(coast.pinches) * COAST_MS;
      const pixelsLeft =
        (Math.hypot(coast.x, coast.y) * COAST_MS) /
        photoPixelsPerPixel(wanted.along);
      if (pinchesLeft < 0.005 && pixelsLeft < 1) coast = undefined;
    }
    // Each value stops easing once it's closer than `near` to where it's
    // going, which is too little to see.
    const settle = (key: keyof typeof wanted, ms: number, near: number) => {
      const gap = wanted[key] - shown[key];
      shown[key] =
        instant || Math.abs(gap) < near
          ? wanted[key]
          : shown[key] + gap * (1 - Math.exp(-elapsed / ms));
    };
    // While the view coasts, it follows its movement as closely as it follows
    // a finger.
    const touching = pointers.size > 0 || coast !== undefined;
    const travel = touching ? FOLLOW_MS : EASE_MS;
    settle("along", travel, 5e-4);
    settle("x", travel, 0.02);
    settle("y", travel, 0.02);
    draw();
    if (pointedAt) lookAgain();
    const still = (Object.keys(wanted) as (keyof typeof wanted)[]).every(
      (key) => wanted[key] === shown[key],
    );
    // Coasting may already have asked for the next frame.
    if (still) last = 0;
    else if (!frame) frame = requestAnimationFrame(step);
  }
  const redraw = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  // Reports what the reader is looking at, once they've stopped moving.
  let resting = 0;
  const report = () => {
    clearTimeout(resting);
    resting = window.setTimeout(() => onRest?.(viewOf()), REST_MS);
  };

  // Moves the reader to a point along the way, with the middle of the view at
  // a point of the photograph, as near it as the photograph's edges allow.
  // Moving the view any other way stops it coasting.
  function go(along: number, x: number, y: number) {
    coast = undefined;
    moveTo(along, x, y);
  }
  // Moves the reader as `go` does, but lets the view keep coasting.
  function moveTo(along: number, x: number, y: number) {
    wanted.along = Math.min(1, Math.max(0, along));
    [wanted.x, wanted.y] = within(wanted.along, x, y);
    slider.value = String(lightYearsFromEarth(wanted.along) / closest);
    redraw();
    report();
  }

  const stagePoint = (event: { clientX: number; clientY: number }) =>
    pointOn(canvas, event);

  // How far a point on the stage is from its middle, in pixels.
  const fromMiddle = (point: { x: number; y: number }) => [
    point.x - canvas.clientWidth / 2,
    point.y - canvas.clientHeight / 2,
  ];

  // Travels to a point along the way. The point of the photograph under
  // `anchor`, a point on the stage, stays where it is; without one, the
  // middle of the view does.
  function travelTo(along: number, anchor?: { x: number; y: number }) {
    const [dx, dy] = anchor ? fromMiddle(anchor) : [0, 0];
    const before = photoPixelsPerPixel(wanted.along);
    const after = photoPixelsPerPixel(Math.min(1, Math.max(0, along)));
    go(
      along,
      wanted.x + dx * (before - after),
      wanted.y + dy * (before - after),
    );
  }

  function viewOf(): View {
    const view: View = {};
    const lightYears = Math.round(lightYearsFromEarth(wanted.along));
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

  // The star at a point of the sky, or -1 if none is within a pixel of the
  // photograph of it.
  function starOn({ ra, dec }: { ra: number; dec: number }) {
    const [x, y] = skyToPixel(solve, ra, dec);
    let found = -1;
    let best = 1;
    for (let star = 0; star < stars.count; star++) {
      const off = Math.hypot(stars.x[star] - x, stars.y[star] - y);
      if (off < best) [found, best] = [star, off];
    }
    return found;
  }

  // Travels to a place, if the view has one, and chooses its star, or none.
  // The travel glides unless `jump` is set.
  function goTo({ place, star }: View, jump = false) {
    if (place) {
      const lightYears = Math.min(closest, Math.max(0, place.lightYears));
      go(alongAt(lightYears), ...skyToPixel(solve, place.ra, place.dec));
    } else {
      // A view with no place is at Earth.
      go(0, wanted.x, wanted.y);
    }
    if (jump) Object.assign(shown, wanted);
    choose(star ? starOn(star) : -1);
  }

  const resizes = new ResizeObserver(() => {
    fitCanvas();
    // A different shape of stage shows more or less of the photograph.
    moveTo(wanted.along, wanted.x, wanted.y);
    keepInView();
    // Resizing the canvas clears it, so it's drawn again before the screen
    // updates. Otherwise it would flash while the panel slides open.
    draw();
  });
  resizes.observe(canvas);

  const stop = new AbortController();
  const signal = stop.signal;

  slider.addEventListener(
    "input",
    () => travelTo(alongAt(Number(slider.value) * closest)),
    { signal },
  );

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      showDetails(false);
      const unit = [1, PIXELS_PER_LINE, stage.clientHeight][event.deltaMode];
      // As in the plain viewer, scrolling up goes closer.
      const sensitivity = event.ctrlKey ? TRACKPAD_PINCH : 1;
      const zoom = event.deltaY * unit * ZOOM_PER_PIXEL * sensitivity;
      travelTo(wanted.along - zoom / wholeWay, stagePoint(event));
    },
    { passive: false, signal },
  );

  // One pointer moves the reader sideways; two pinch to travel, spreading
  // apart to go closer, and move the reader as they move together.
  let start = { x: 0, y: 0, spread: 0, along: 0, aimX: 0, aimY: 0 };
  const spreadOf = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const middleOf = () => {
    const points = [...pointers.values()];
    const average = (key: "x" | "y") =>
      points.reduce((sum, point) => sum + point[key], 0) / points.length;
    return { x: average("x"), y: average("y") };
  };
  const begin = () => {
    start = {
      ...middleOf(),
      spread: spreadOf(),
      along: wanted.along,
      aimX: wanted.x,
      aimY: wanted.y,
    };
  };

  // Whether the pointers pressed on the stage could still be a click or a
  // tap: only one has been pressed, and it hasn't moved far.
  let tapping = false;
  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      stage.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, stagePoint(event));
      // Touching a coasting view stops it, and doesn't count as a tap.
      tapping = pointers.size === 1 && !coast;
      coast = undefined;
      if (pointers.size === 1) recent.length = 0;
      hover(undefined);
      begin();
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (event) => {
      if (pointers.size === 0 && event.pointerType !== "touch")
        hover(stagePoint(event));
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, stagePoint(event));
      const now = middleOf();
      if (Math.hypot(now.x - start.x, now.y - start.y) >= TAP) tapping = false;
      if (!tapping) showDetails(false);
      if (pointers.size > 1 && start.spread > 0) {
        // The point of the photograph that was between the fingers stays
        // between them.
        const along = alongAt(
          pinchedTo(
            pinchesTo(lightYearsFromEarth(start.along)) +
              Math.log2(spreadOf() / start.spread),
          ),
        );
        const [fromX, fromY] = fromMiddle(start);
        const [toX, toY] = fromMiddle(now);
        const before = photoPixelsPerPixel(start.along);
        const after = photoPixelsPerPixel(along);
        const moved = after * dragSpeed(along);
        go(
          along,
          start.aimX + fromX * (before - after) - (toX - fromX) * moved,
          start.aimY + fromY * (before - after) - (toY - fromY) * moved,
        );
        remember(event.timeStamp);
        return;
      }
      // Dragging right moves the reader left, so the view moves the way the
      // pointer does.
      const scale = photoPixelsPerPixel(wanted.along);
      const speed = dragSpeed(wanted.along);
      const x = start.aimX - (now.x - start.x) * scale * speed;
      const y = start.aimY - (now.y - start.y) * scale * speed;
      go(wanted.along, x, y);
      // The photograph stops at its edges, and dragging back moves it again
      // straight away.
      start.aimX += wanted.x - x;
      start.aimY += wanted.y - y;
      remember(event.timeStamp);
    },
    { signal },
  );
  const remember = (time: number) => {
    recent.push({
      time,
      pinches: pinchesTo(lightYearsFromEarth(wanted.along)),
      x: wanted.x,
      y: wanted.y,
    });
    while (time - recent[0].time > SPEED_MS) recent.shift();
  };
  // The view keeps moving after the last finger lifts if it was moving just
  // before.
  const fling = (time: number) => {
    const [first, latest] = [recent[0], recent.at(-1)];
    recent.length = 0;
    if (!first || !latest || reducedMotion.matches) return;
    const took = latest.time - first.time;
    if (time - latest.time > STILL_MS || took <= 0) return;
    coast = {
      pinches: (latest.pinches - first.pinches) / took,
      x: (latest.x - first.x) / took,
      y: (latest.y - first.y) / took,
    };
  };
  const end = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size > 0) {
      tapping = false;
      return begin();
    }
    if (!tapping && event.type === "pointerup") fling(event.timeStamp);
    if (tapping && event.type === "pointerup") {
      const reach = event.pointerType === "mouse" ? CLICK_REACH : TOUCH_REACH;
      choose(starAt(fromMiddle(stagePoint(event)), reach));
    }
    if (event.pointerType !== "touch") hover(stagePoint(event));
    redraw();
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointerleave", () => hover(undefined), { signal });
  stage.addEventListener("pointercancel", end, { signal });

  stage.closest("dialog")?.addEventListener(
    "keydown",
    (event) => {
      // Escape deselects a chosen star before it closes the viewer.
      if (event.key === "Escape" && chosen >= 0) {
        choose(-1);
        event.preventDefault();
        return;
      }
      const travel: Record<string, number> = {
        "+": 1,
        "=": 1,
        PageUp: 1,
        "-": -1,
        _: -1,
        PageDown: -1,
      };
      // On the slider, the arrow keys travel by the same step as + and -,
      // instead of the slider's own step, which barely moves at all.
      const onSlider = event.target === slider;
      const across: Record<string, [number, number]> = onSlider
        ? {}
        : {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
          };
      if (onSlider) {
        Object.assign(travel, {
          ArrowRight: 1,
          ArrowUp: 1,
          ArrowLeft: -1,
          ArrowDown: -1,
        });
      }
      if (event.key in travel) {
        travelTo(wanted.along + (travel[event.key] * KEY_ZOOM) / wholeWay);
      } else if (event.key in across) {
        const [right, down] = across[event.key];
        const step =
          KEY_PAN *
          Math.min(canvas.clientWidth, canvas.clientHeight) *
          photoPixelsPerPixel(wanted.along);
        go(wanted.along, wanted.x + right * step, wanted.y + down * step);
      } else if (event.key === "Home" || event.key === "0") travelTo(0);
      else if (event.key === "End") travelTo(1);
      else if (
        event.key.toLowerCase() === "n" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        choose(nextStar(event.shiftKey ? -1 : 1));
      } else return;
      event.preventDefault();
    },
    { signal },
  );

  part(about, "deselect").addEventListener("click", () => choose(-1), {
    signal,
  });
  // Under the stage, the reader drags the panel's bar, or its summary
  // while that's all it shows, to make it taller or shorter. Letting go
  // settles it at the height it was moving toward, or closes it if it's
  // nearly gone. Tapping the bar switches between the two heights, and
  // tapping the glimpse of the details below the summary shows them.
  const handle = part(about, "handle");
  const peek = part(about, "peek");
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
    if (drag || event.button !== 0) return;
    const target = event.currentTarget as HTMLElement;
    if (
      target === summary &&
      (event.pointerType === "mouse" || about.hasAttribute("data-more"))
    )
      return;
    target.setPointerCapture(event.pointerId);
    const { y } = stagePoint(event);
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
    const { y } = stagePoint(event);
    if (Math.abs(y - drag.startY) >= TAP) drag.moved = true;
    if (y !== drag.lastY) drag.rising = y < drag.lastY;
    drag.lastY = y;
    const height = drag.from + drag.startY - y;
    about.style.setProperty(
      "--panel-height",
      `${Math.min(Math.max(height, 0), heightOf(true))}px`,
    );
  };
  const endDrag = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const { moved, rising } = drag;
    drag = undefined;
    about.removeAttribute("data-dragging");
    if (event.type === "pointercancel") return fitPanel();
    if (!moved) {
      if (event.currentTarget !== summary)
        showDetails(!about.hasAttribute("data-more"));
      return fitPanel();
    }
    if (!rising && scroll.offsetHeight < heightOf(false) * CLOSE_BELOW)
      return choose(-1);
    showDetails(rising);
    fitPanel();
  };
  for (const grip of [handle, summary, peek]) {
    grip.addEventListener("pointerdown", startDrag, { signal });
    grip.addEventListener("pointermove", moveDrag, { signal });
    grip.addEventListener("pointerup", endDrag, { signal });
    grip.addEventListener("pointercancel", endDrag, { signal });
  }
  // A keyboard or screen reader reaching the details shows them.
  about.addEventListener(
    "focusin",
    (event) => {
      if (part(about, "details").contains(event.target as Node))
        showDetails(true);
    },
    { signal },
  );
  addEventListener("resize", fitPanel, { signal });

  travelTo(0);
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
      cancelAnimationFrame(frame);
      cancelAnimationFrame(looking);
      clearTimeout(resting);
      gl!.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * A dash from `from` to `to` as an SVG path, `fromHalf` and `toHalf` pixels
 * either side of the line at each end, and longer by `extend` pixels at both.
 */
function dash(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromHalf: number,
  toHalf: number,
  extend: number,
) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const [ax, ay] = [from.x - dx * extend, from.y - dy * extend];
  const [bx, by] = [to.x + dx * extend, to.y + dy * extend];
  // Across the line, at a right angle to it.
  const [nx, ny] = [-dy, dx];
  return (
    `M${ax + nx * fromHalf} ${ay + ny * fromHalf}` +
    `L${bx + nx * toHalf} ${by + ny * toHalf}` +
    `L${bx - nx * toHalf} ${by - ny * toHalf}` +
    `L${ax - nx * fromHalf} ${ay - ny * fromHalf}Z`
  );
}

/** A circle as an SVG path. */
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/**
 * A star's color from Gaia's blue minus red (BP − RP), roughly as a camera
 * shows it: blue-white for hot stars, through white, to orange for cool and
 * reddened ones. Kept pale, as the photograph's stars are.
 */
function tint(color: number): [number, number, number] {
  if (color === NO_COLOR) return [1, 1, 1];
  const stops: [number, number, number, number][] = [
    [-0.4, 0.66, 0.76, 1],
    [0.3, 0.86, 0.9, 1],
    [0.8, 1, 0.97, 0.92],
    [1.5, 1, 0.86, 0.7],
    [2.5, 1, 0.74, 0.52],
    [4, 1, 0.64, 0.42],
  ];
  const c = color / 1000;
  const after = stops.findIndex(([at]) => at >= c);
  if (after === 0) return stops[0].slice(1) as [number, number, number];
  if (after === -1) return stops.at(-1)!.slice(1) as [number, number, number];
  const [a, ...from] = stops[after - 1];
  const [b, ...to] = stops[after];
  const t = (c - a) / (b - a);
  return from.map((v, i) => v + (to[i] - v) * t) as [number, number, number];
}

/**
 * A photograph as a texture, at most `longest` pixels on its longer side,
 * and made smaller if it's too big for the GPU.
 */
async function loadTexture(
  gl: WebGL2RenderingContext,
  src: string,
  longest = Infinity,
) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const largest = Math.min(longest, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shrink = Math.min(
    1,
    largest / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const bitmap = await createImageBitmap(image, {
    resizeWidth: Math.floor(image.naturalWidth * shrink),
    resizeHeight: Math.floor(image.naturalHeight * shrink),
    resizeQuality: "high",
  });
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  if (anisotropy) {
    gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  bitmap.close();
  return texture;
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "A shader didn’t compile");
    }
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(made) ?? "The shaders didn’t link");
  }
  const found = new Map<string, WebGLUniformLocation | null>();
  return {
    program: made,
    uniforms(name: string) {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(made, name));
      return found.get(name)!;
    },
  };
}

/** Vertices interleaved as named attributes of the given sizes. */
function shape(
  gl: WebGL2RenderingContext,
  made: WebGLProgram,
  vertices: Float32Array,
  attributes: [string, number][],
) {
  const array = gl.createVertexArray()!;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const stride = attributes.reduce((sum, [, size]) => sum + size, 0) * 4;
  let offset = 0;
  for (const [name, size] of attributes) {
    const location = gl.getAttribLocation(made, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    offset += size * 4;
  }
  gl.bindVertexArray(null);
  return array;
}

/**
 * The view from `eye`, still looking along z toward the photograph, with the
 * photograph's top up. Turning the y and z axes around puts the scene the
 * way WebGL expects: y up the screen, and looking toward negative z.
 */
function view(eye: number[]) {
  // prettier-ignore
  return [
    1, 0, 0, 0,
    0, -1, 0, 0,
    0, 0, -1, 0,
    -eye[0], eye[1], eye[2], 1,
  ];
}

/**
 * A perspective projection showing `tanHalf` above and below the middle of
 * the view, per unit of distance, shifted so that `center` stays in the
 * middle of the screen. The camera never turns, so the photograph stays a
 * flat rectangle facing the reader while the stars move against it. Nothing
 * nearer than a tenth of a light-year is shown.
 */
function perspective(
  tanHalf: number,
  aspect: number,
  eye: number[],
  center: number[],
) {
  const near = 0.1;
  const far = 1e6;
  const f = 1 / tanHalf;
  const ahead = center[2] - eye[2];
  const shiftX = ((f / aspect) * (center[0] - eye[0])) / ahead;
  const shiftY = (-f * (center[1] - eye[1])) / ahead;
  // prettier-ignore
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    shiftX, shiftY, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
}

/** Two 4×4 matrices multiplied, column by column, as WebGL stores them. */
function multiply(a: number[], b: number[]) {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[column * 4 + k];
      out[column * 4 + row] = sum;
    }
  }
  return out;
}

const PHOTO_VERTEX = `#version 300 es
uniform mat4 viewProjection;
in vec3 position;
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = viewProjection * vec4(position, 1.0);
}`;

// The photograph with its stars, fading to the starless one as the drawn
// stars fade in.
const PHOTO_FRAGMENT = `#version 300 es
precision mediump float;
uniform sampler2D photograph;
uniform sampler2D starless;
uniform float fade;
in vec2 at;
out vec4 color;
void main() {
  color = mix(texture(photograph, at), texture(starless, at), fade);
}`;

// Each star is a point as wide as its light reaches. Its brightness is how
// Gaia measured it from Earth, compressed as the photograph's stretch
// compresses it, then made brighter by how much nearer the reader is.
const STAR_VERTEX = `#version 300 es
uniform mat4 viewProjection;
uniform vec3 eye;
uniform float fade;
// How many pixels of the screen one pixel of the photograph spans, for
// something as far away as the photograph is from Earth.
uniform float pixelsPerPixel;
// How many pixels of the canvas one pixel of the page spans.
uniform float screenPixel;
uniform float largestPoint;
in vec3 position;
in float magnitude;
in vec3 tint;
out vec3 light;
out float coreLight;
out float haloLight;
out float glowLight;
out float core;
out float halo;
out float glow;
out float size;
void main() {
  gl_Position = viewProjection * vec4(position, 1.0);
  float closer = length(position) / distance(position, eye);
  float brightness = fade * pow(10.0, -0.4 * ${STRETCH} * (magnitude - ${FULL_MAGNITUDE})) * closer * closer;
  // A core or halo narrower than the screen can draw smoothly is drawn
  // wider, and fainter to keep the same total light.
  float wantedCore = ${CORE.toFixed(2)} * pixelsPerPixel;
  float wantedHalo = ${HALO.toFixed(2)} * pixelsPerPixel;
  core = max(wantedCore, ${SMALLEST.toFixed(2)});
  halo = max(wantedHalo, ${SMALLEST.toFixed(2)});
  coreLight = min(brightness * ${(1 - HALO_SHARE).toFixed(3)} * pow(wantedCore / core, 2.0), 1e5);
  haloLight = min(brightness * ${HALO_SHARE.toFixed(3)} * pow(wantedHalo / halo, 2.0), 1e5);
  // The glow's light is a share of what the star has gained by coming closer.
  glow = ${GLOW.toFixed(2)} * screenPixel;
  glowLight = min(brightness * ${GLOW_SHARE.toFixed(3)} * max(1.0 - 1.0 / (closer * closer), 0.0), 1e5);
  // A star too faint to change a pixel's value isn't drawn at all.
  if ((coreLight + haloLight + glowLight) * 255.0 < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  // Out to where the star's light falls below what the screen can show.
  float reach = max(
    core * sqrt(2.0 * log(max(coreLight * 255.0, 1.0))),
    max(
      halo * sqrt(2.0 * log(max(haloLight * 255.0, 1.0))),
      glow * sqrt(pow(max(glowLight * 255.0, 1.0), ${(1 / GLOW_FALLOFF).toFixed(3)}) - 1.0)
    )
  );
  size = min(2.0 * reach + 2.0, largestPoint);
  gl_PointSize = size;
  light = tint;
}`;

const STAR_FRAGMENT = `#version 300 es
precision highp float;
in vec3 light;
in float coreLight;
in float haloLight;
in float glowLight;
in float core;
in float halo;
in float glow;
in float size;
out vec4 color;
void main() {
  vec2 offset = (gl_PointCoord - 0.5) * size;
  float r2 = dot(offset, offset);
  float profile = coreLight * exp(-r2 / (2.0 * core * core))
    + haloLight * exp(-r2 / (2.0 * halo * halo))
    + glowLight * pow(1.0 + r2 / (glow * glow), -${GLOW_FALLOFF.toFixed(2)});
  // Light builds up toward white and stops there, as a bright star in a
  // stretched photograph fills its middle.
  float shown = 1.0 - exp(-profile);
  color = vec4(light * shown, 1.0);
}`;
