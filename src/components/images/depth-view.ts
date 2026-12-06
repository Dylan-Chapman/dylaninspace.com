/**
 * The depth view: the photograph placed at the photographed object's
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
 * The reader travels toward the point of the photograph in the middle of the
 * stage, by scrolling, pinching or the slider. Scrolling and pinching head
 * for the point under the pointer or between the fingers, as zooming a map
 * does.
 *
 * Dragging moves the reader sideways, without turning, so nearer stars pass
 * faster than the photograph behind them, as nearby trees pass faster than
 * distant hills seen from a train. Stars a set distance ahead of the reader
 * keep up with the pointer, so the closer the reader comes, the faster the
 * photograph moves. The reader can move only as far as keeps the photograph
 * covering the stage. From Earth, where it just fits, that's nowhere:
 * dragging past the limit stretches a little and springs back. So coming
 * back to Earth always returns the reader to where the photograph was taken
 * from, and the view there is the photograph exactly.
 *
 * At the start the view is the photograph itself, with the stars it was
 * taken with; as soon as the reader moves, it fades to the starless
 * photograph with the stars drawn.
 *
 * Clicking or tapping a star chooses it, without moving the reader. A ring
 * marks it, with its distance beside it, and a dotted line runs where it
 * probably is: Gaia measures a star's direction far more precisely than its
 * distance, so that's a stretch of the line from Earth through the star. The
 * marks keep the same size on the screen however near the star is, with a
 * dark edge so they show against bright parts of the photograph. A panel
 * under the stage describes the star, and the slider shows its distances.
 * Clicking empty sky, Escape or the panel's button deselects it.
 */
import {
  readStars,
  pixelToSky,
  skyToPixel,
  NO_COLOR,
  type PlateSolve,
} from "@/utils/stars";

export interface Scene {
  /** The photograph, the starless one at the same size, and the stars. */
  photograph: string;
  starless: string;
  stars: string;
  /** How far away the photographed object is, in light-years. */
  distance: number;
  plateSolve: PlateSolve;
  width: number;
  height: number;
}

export interface Controls {
  /** What the view fills, and where the reader's scrolling and dragging land. */
  stage: HTMLElement;
  /** A range input from 0 to 1, for how far along the way the reader is. */
  slider: HTMLInputElement;
  /** Where to say how far from Earth the reader is. */
  distance: HTMLElement;
  /**
   * Where a chosen star is shown. Over the stage, `marks` holds the paths
   * for its ring and dotted line (data-star-ring, data-star-line) and the tag
   * beside the ring (data-star-tag). `about` is the panel that describes it,
   * with a heading and text (data-star-heading, data-star-text) and a button
   * that deselects it (data-star-deselect). `range` lies along the slider,
   * with a band for where the star probably is (data-star-band) and a tick
   * for its most likely distance (data-star-tick).
   */
  marks: HTMLElement;
  about: HTMLElement;
  range: HTMLElement;
}

// How close the reader can come: the photograph is shown at most this many
// times larger than from Earth, which for the Rosette is about 380
// light-years from it. Much closer and it turns to blur.
const MOST_MAGNIFIED = 12;
// How much one pixel of scrolling magnifies the photograph, as a natural
// logarithm: one turn of a mouse wheel brings it about 7% closer. Slow enough
// that stars pass one by one, which shows how far apart they are.
const ZOOM_PER_PIXEL = 0.00065;
// Which stars keep up with the pointer when dragging: those ahead of the
// reader by this share of the distance from Earth to the photograph. Nearer
// stars pass faster than the pointer, and the photograph more slowly. As the
// reader comes closer, these stars are a larger part of the way that's left,
// so the photograph moves faster, until it keeps up with the pointer itself.
const KEEPING_UP = 0.05;
// How far dragging past the limit moves the photograph at most, as a share of
// the stage's height.
const OVERDRAG = 0.05;
// How far one press of a key magnifies the photograph, as a natural
// logarithm, and moves it across the stage, as a share of the stage.
const KEY_ZOOM = 0.1;
const KEY_PAN = 0.1;
// How much of the way the fade from the photograph to the drawn stars takes.
const FADE = 0.025;
// How quickly the view catches up with the reader's scrolling, springs back
// after dragging past the limit, and follows a finger, in milliseconds.
// Travel glides for a while after each turn of the wheel, rather than jumping.
const EASE_MS = 400;
const RETURN_MS = 450;
const FOLLOW_MS = 30;
// How long the reader has to stop moving, in milliseconds, before the view
// reports where they are. The glide itself takes several seconds to finish.
const REST_MS = 300;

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
// brighter shows about 1.7 times the light, not 2.5 times.
const STRETCH = 0.59;
// The narrowest a star is drawn, in pixels of the screen, so that it doesn't
// flicker as it moves between pixels.
const SMALLEST = 0.6;

// Closer to Earth than this, in light-years, the reader counts as at Earth.
const NEAR_EARTH = 5;

// A pointer that moves less than this many pixels between pressing and
// letting go is a click or a tap, which chooses a star, not a drag.
const TAP = 6;
// How far from a star, in pixels, beyond the edge of its light, a click or a
// finger can be and still choose it.
const CLICK_REACH = 10;
const TOUCH_REACH = 22;
// The ring around a chosen star: how far it is from the star at least, and
// how much further out than the star's light, in pixels. The tag with the
// star's distance is this far out from the ring.
const RING = 9;
const RING_GAP = 4;
const LEADER = 12;
// Points nearer the reader than this, in light-years, aren't marked.
const NEAREST_MARK = 0.5;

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
 * Opens the depth view on the stage, once the photographs and stars have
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
  const { stage, slider, distance: label, marks, about, range } = controls;
  const part = <T extends Element = HTMLElement>(
    within: Element,
    name: string,
  ) => within.querySelector<T>(`[data-star-${name}]`)!;
  const lines = marks.querySelectorAll("[data-star-line]");
  const rings = marks.querySelectorAll("[data-star-ring]");
  const tag = part(marks, "tag");
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw new Error("This browser can’t show the depth view.");

  const [photograph, starless, stars] = await Promise.all([
    loadTexture(gl, scene.photograph),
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
  // stage, in the photograph's pixels; and how far they've dragged past the
  // limit, in heights of the stage. The view eases toward `wanted`.
  const wanted = {
    along: 0,
    x: width / 2,
    y: height / 2,
    pastX: 0,
    pastY: 0,
  };
  const shown = { ...wanted };
  // The pointers pressed on the stage, by id, where they are now.
  const pointers = new Map<number, { x: number; y: number }>();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // From Earth, the photograph fits the stage, as the plain viewer shows it.
  const halfHeightOfView = () => {
    const aspect = canvas.width / canvas.height;
    return Math.max((height / 2) * pixel, ((width / 2) * pixel) / aspect);
  };
  const lightYearsFromEarth = (along: number) =>
    nebula * (1 - 1 / MOST_MAGNIFIED ** along);
  // How fast the photograph moves when dragging, as a share of the pointer's
  // speed. Seen from the side, things pass more slowly the further away they
  // are, so this is how far ahead the stars that keep up are, as a share of
  // the distance left to the photograph.
  const dragSpeed = (along: number) =>
    Math.min(1, (KEEPING_UP * nebula) / (nebula - lightYearsFromEarth(along)));
  // How many of the photograph's pixels one pixel of the stage spans. The
  // photograph grows by the same factor that the distance left to it shrinks.
  const photoPixelsPerPixel = (along: number) =>
    (2 * halfHeightOfView()) /
    pixel /
    canvas.clientHeight /
    MOST_MAGNIFIED ** along;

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

  // Where the reader is as the view is shown now: their eye, and the point of
  // the photograph's plane in the middle of the view.
  function camera() {
    const fromEarth = lightYearsFromEarth(shown.along);
    // While travel eases, the middle of the view can briefly be nearer an
    // edge than the distance allows, so it's kept inside here too.
    const [x, y] = within(shown.along, shown.x, shown.y);
    const past = canvas.clientHeight * photoPixelsPerPixel(shown.along);
    const aim = onPlane(x + shown.pastX * past, y + shown.pastY * past);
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
  function onStage(point: ArrayLike<number>, eye: number[], aim: number[]) {
    const scale = photoPixelsPerPixel(shown.along) * pixel * nebula;
    const out = (nebula - eye[2]) / (point[2] - eye[2]);
    return [0, 1].map(
      (axis) =>
        (eye[axis] + (point[axis] - eye[axis]) * out - aim[axis]) / scale,
    );
  }

  // How far a star's light reaches on the stage, in pixels, as the star
  // shader draws it once the drawn stars have faded in, or 0 if it's too
  // faint to draw. The shader can't report it, so this repeats its sums.
  function reachOf(star: number, eye: number[]) {
    const at = starVertices.subarray(star * 7, star * 7 + 3);
    const fromEye = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
    const magnitude =
      starVertices[star * 7 + 3] + 5 * Math.log10(fromEye / Math.hypot(...at));
    const brightness = 10 ** (-0.4 * STRETCH * (magnitude - FULL_MAGNITUDE));
    const pixelsPerPixel = (canvas.height / 2 / halfHeightOfView()) * pixel;
    let reach = 0;
    let light = 0;
    for (const [width, share] of [
      [CORE, 1 - HALO_SHARE],
      [HALO, HALO_SHARE],
    ]) {
      const wanted = width * pixelsPerPixel;
      const drawn = Math.max(wanted, SMALLEST);
      const peak = brightness * share * (wanted / drawn) ** 2;
      light += peak;
      reach = Math.max(
        reach,
        drawn * Math.sqrt(2 * Math.log(Math.max(peak * 255, 1))),
      );
    }
    return light * 255 < 0.5 ? 0 : reach / window.devicePixelRatio;
  }

  function draw() {
    if (!canvas.width || !canvas.height) return;
    const { fromEarth, eye, aim } = camera();
    const tanHalf = halfHeightOfView();
    const viewProjection = multiply(
      perspective(tanHalf, canvas.width / canvas.height, eye, aim),
      view(eye),
    );
    const moved =
      shown.along / FADE +
      Math.hypot(shown.pastX, shown.pastY) / (OVERDRAG / 4);
    const fade = smoothstep(Math.min(1, moved));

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
      gl!.uniform1f(starProgram.uniforms("largestPoint"), largestPoint);
      gl!.bindVertexArray(starShape);
      gl!.drawArrays(gl!.POINTS, 0, stars.count);
    }

    label.textContent =
      fromEarth < NEAR_EARTH
        ? "At Earth"
        : `${roughly(fromEarth)} light-years from Earth`;
    slider.setAttribute("aria-valuetext", label.textContent);
    if (chosen >= 0) mark(eye, aim);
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
    for (let star = 0; star < stars.count; star++) {
      if (starVertices[star * 7 + 2] - eye[2] < NEAREST_MARK) continue;
      const [x, y] = onStage(starVertices.subarray(star * 7), eye, aim);
      const off = Math.hypot(x - point[0], y - point[1]);
      if (off > reach + 50) continue;
      const light = reachOf(star, eye);
      if (light && off - light < best) [found, best] = [star, off - light];
    }
    return found;
  }

  // How far along the way a distance from Earth in light-years is, from 0 at
  // Earth to 1 as close as the reader can come.
  const alongAt = (lightYears: number) =>
    Math.min(
      1,
      Math.log(nebula / Math.max(nebula - lightYears, 1e-9)) /
        Math.log(MOST_MAGNIFIED),
    );

  // Chooses a star, or with -1 deselects it, and describes it.
  function choose(star: number) {
    chosen = star;
    report();
    marks.style.opacity = star < 0 ? "0" : "1";
    about.hidden = range.hidden = star < 0;
    if (star < 0) return;
    const [likely, nearest, farthest] = [
      stars.distance[star],
      stars.nearest[star],
      stars.farthest[star],
    ];
    tag.textContent = `${roughly(likely)} ly`;
    part(about, "heading").textContent =
      `${roughly(likely)} light-years from Earth`;
    const apart = Math.abs(nebula - likely);
    const where =
      nearest <= nebula && nebula <= farthest
        ? "Perhaps as far away as the photographed object itself."
        : `About ${roughly(apart)} light-years ${likely < nebula ? "in front of" : "behind"} the photograph.`;
    part(about, "text").textContent =
      `${where} The dotted line shows where it probably is: between ${roughly(nearest)} and ${roughly(farthest)} light-years away.`;
    // The slider's thumb stops half its width from each end, and so do the
    // marks, so they line up with where the thumb would be. A star further
    // away than the reader can go has none.
    range.hidden = nearest >= lightYearsFromEarth(1);
    const band = part(range, "band");
    band.style.left = `${alongAt(nearest) * 100}%`;
    band.style.right = `${(1 - alongAt(farthest)) * 100}%`;
    part(range, "tick").style.left = `${alongAt(likely) * 100}%`;
    redraw();
  }

  // Moves the chosen star's marks to where it is on the stage.
  function mark(eye: number[], aim: number[]) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const unit = place(stars.x[chosen], stars.y[chosen], 1);
    const ahead = (lightYears: number) => unit[2] * lightYears - eye[2];
    const toStage = (lightYears: number) => {
      const [x, y] = onStage(
        unit.map((v) => v * lightYears),
        eye,
        aim,
      );
      return [x + w / 2, y + h / 2];
    };
    const likely = stars.distance[chosen];
    const seen = ahead(likely) >= NEAREST_MARK;
    const star = toStage(likely);
    const ring = Math.max(RING, (seen ? reachOf(chosen, eye) : 0) + RING_GAP);

    // The dotted line, from where it comes into view to where it ends, with
    // a gap for the ring.
    let path = "";
    let toward = [0, 0];
    const farthest = stars.farthest[chosen];
    if (ahead(farthest) >= NEAREST_MARK) {
      const nearest = Math.max(
        stars.nearest[chosen],
        (eye[2] + NEAREST_MARK) / unit[2],
      );
      const ends = clip(toStage(nearest), toStage(farthest), w, h);
      if (ends) {
        const [a, b] = ends;
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        toward = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
        const at = (t: number) =>
          `${a[0] + toward[0] * t} ${a[1] + toward[1] * t}`;
        // The star lies on the line, so the gap is either side of it.
        const middle = seen
          ? (star[0] - a[0]) * toward[0] + (star[1] - a[1]) * toward[1]
          : Infinity;
        const pieces = [
          [0, Math.min(length, middle - ring)],
          [Math.max(0, middle + ring), length],
        ];
        for (const [from, to] of pieces) {
          if (to > from) path += `M${at(from)}L${at(to)}`;
        }
      }
    }
    lines.forEach((line) => line.setAttribute("d", path));

    // The ring, and a short line out to the tag. The tag goes up and to the
    // right if it can, but stays on the stage and keeps clear of the dotted
    // line.
    tag.hidden = !seen;
    if (!seen) {
      rings.forEach((r) => r.setAttribute("d", ""));
      return;
    }
    const out = ring + LEADER;
    const [right, up] = [
      [1, -1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]
      .map(([right, up]) => {
        const x = star[0] + right * (out + tag.offsetWidth);
        const y = star[1] + up * (out + tag.offsetHeight);
        const fits = x > 0 && x < w && y > 0 && y < h;
        const along = Math.abs(right * toward[0] + up * toward[1]);
        return { side: [right, up], worse: (fits ? 0 : 2) + along };
      })
      .reduce((best, next) =>
        next.worse < best.worse - 0.1 ? next : best,
      ).side;
    const corner = (out: number) => [
      star[0] + right * out * Math.SQRT1_2,
      star[1] + up * out * Math.SQRT1_2,
    ];
    const [fromX, fromY] = corner(ring);
    const [toX, toY] = corner(ring + LEADER);
    const ringPath =
      `M${star[0] - ring} ${star[1]}a${ring} ${ring} 0 1 0 ${2 * ring} 0` +
      `a${ring} ${ring} 0 1 0 ${-2 * ring} 0M${fromX} ${fromY}L${toX} ${toY}`;
    rings.forEach((r) => r.setAttribute("d", ringPath));
    tag.style.transform = `translate(${right > 0 ? toX : toX - tag.offsetWidth}px, ${up < 0 ? toY - tag.offsetHeight : toY}px)`;
  }

  // Draw only while something is moving, so a still view costs nothing.
  let frame = 0;
  let last = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = last ? Math.min(now - last, 100) : 16;
    last = now;
    const instant = reducedMotion.matches;
    // Each value stops easing once it's closer than `near` to where it's
    // going, which is too little to see.
    const settle = (key: keyof typeof wanted, ms: number, near: number) => {
      const gap = wanted[key] - shown[key];
      shown[key] =
        instant || Math.abs(gap) < near
          ? wanted[key]
          : shown[key] + gap * (1 - Math.exp(-elapsed / ms));
    };
    const touching = pointers.size > 0;
    const travel = touching ? FOLLOW_MS : EASE_MS;
    settle("along", travel, 5e-4);
    settle("x", travel, 0.02);
    settle("y", travel, 0.02);
    const back = touching ? FOLLOW_MS : RETURN_MS / 3;
    settle("pastX", back, 1e-4);
    settle("pastY", back, 1e-4);
    draw();
    const still = (Object.keys(wanted) as (keyof typeof wanted)[]).every(
      (key) => wanted[key] === shown[key],
    );
    if (!still) frame = requestAnimationFrame(step);
    else last = 0;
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
  function go(along: number, x: number, y: number) {
    wanted.along = Math.min(1, Math.max(0, along));
    [wanted.x, wanted.y] = within(wanted.along, x, y);
    slider.value = String(wanted.along);
    redraw();
    report();
  }

  // How far a point on the screen, as an event gives it, is from the middle
  // of the stage, in pixels.
  const fromMiddle = (point: { x: number; y: number }) => {
    const box = canvas.getBoundingClientRect();
    return [
      point.x - box.left - box.width / 2,
      point.y - box.top - box.height / 2,
    ];
  };

  // Travels to a point along the way. The point of the photograph under
  // `anchor`, a point on the screen, stays where it is; without one, the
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
      const closest = lightYearsFromEarth(1);
      const lightYears = Math.min(closest, Math.max(0, place.lightYears));
      go(alongAt(lightYears), ...skyToPixel(solve, place.ra, place.dec));
      if (jump) Object.assign(shown, wanted);
    }
    choose(star ? starOn(star) : -1);
  }

  const resizes = new ResizeObserver(() => {
    fitCanvas();
    // A different shape of stage shows more or less of the photograph.
    go(wanted.along, wanted.x, wanted.y);
  });
  resizes.observe(canvas);

  const stop = new AbortController();
  const signal = stop.signal;

  slider.addEventListener("input", () => travelTo(Number(slider.value)), {
    signal,
  });

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const unit = [1, 16, stage.clientHeight][event.deltaMode];
      // As in the plain viewer, scrolling up goes closer. A pinch on a
      // trackpad arrives as a scroll with the Control key held, in much
      // smaller steps, so it's made more sensitive.
      const sensitivity = event.ctrlKey ? 5 : 1;
      const zoom = event.deltaY * unit * ZOOM_PER_PIXEL * sensitivity;
      travelTo(wanted.along - zoom / Math.log(MOST_MAGNIFIED), {
        x: event.clientX,
        y: event.clientY,
      });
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
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      tapping = pointers.size === 1;
      begin();
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (event) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const now = middleOf();
      if (Math.hypot(now.x - start.x, now.y - start.y) >= TAP) tapping = false;
      if (pointers.size > 1 && start.spread > 0) {
        // The point of the photograph that was between the fingers stays
        // between them.
        const grown = spreadOf() / start.spread;
        const along = Math.min(
          1,
          Math.max(0, start.along + Math.log(grown) / Math.log(MOST_MAGNIFIED)),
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
        wanted.pastX = wanted.pastY = 0;
        return;
      }
      // Dragging right moves the reader left, so the view moves the way the
      // pointer does.
      const scale = photoPixelsPerPixel(wanted.along);
      const speed = dragSpeed(wanted.along);
      const x = start.aimX - (now.x - start.x) * scale * speed;
      const y = start.aimY - (now.y - start.y) * scale * speed;
      go(wanted.along, x, y);
      // Past the limit, the view stretches less the further the drag goes.
      const most = OVERDRAG * canvas.clientHeight;
      const stretch = (beyond: number) =>
        (beyond * most) / (most + Math.abs(beyond)) / canvas.clientHeight;
      // How far the pointer has gone past the limit, so the stretch feels
      // the same however fast the photograph moves.
      wanted.pastX = stretch((x - wanted.x) / scale / speed);
      wanted.pastY = stretch((y - wanted.y) / scale / speed);
    },
    { signal },
  );
  const end = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size > 0) {
      tapping = false;
      return begin();
    }
    if (tapping && event.type === "pointerup") {
      const reach = event.pointerType === "mouse" ? CLICK_REACH : TOUCH_REACH;
      choose(starAt(fromMiddle(event), reach));
    }
    wanted.pastX = 0;
    wanted.pastY = 0;
    redraw();
  };
  stage.addEventListener("pointerup", end, { signal });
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
      if (event.target === slider) return;
      const travel: Record<string, number> = {
        "+": 1,
        "=": 1,
        PageUp: 1,
        "-": -1,
        _: -1,
        PageDown: -1,
      };
      const across: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (event.key in travel) {
        travelTo(
          wanted.along +
            (travel[event.key] * KEY_ZOOM) / Math.log(MOST_MAGNIFIED),
        );
      } else if (event.key in across) {
        const [right, down] = across[event.key];
        const step =
          KEY_PAN *
          Math.min(canvas.clientWidth, canvas.clientHeight) *
          photoPixelsPerPixel(wanted.along);
        go(wanted.along, wanted.x + right * step, wanted.y + down * step);
      } else if (event.key === "Home" || event.key === "0") travelTo(0);
      else if (event.key === "End") travelTo(1);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  part(about, "deselect").addEventListener(
    "click",
    () => {
      choose(-1);
      // The button is hidden with the panel, so the viewer takes the focus
      // back, for its keys to keep working.
      stage.closest("dialog")?.focus();
    },
    { signal },
  );

  travelTo(0);
  if (opening) goTo(opening, true);

  return {
    /** Glides to a view's place, if it has one, and chooses its star. */
    goTo(view: View) {
      goTo(view);
    },
    /** Stops drawing, removes the view and frees its memory on the GPU. */
    close() {
      choose(-1);
      stop.abort();
      resizes.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(resting);
      gl!.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** A number of light-years to the nearest ten, written out, as "2,870". */
const roughly = (lightYears: number) =>
  (Math.round(lightYears / 10) * 10).toLocaleString("en-US");

/**
 * The part of the line from `a` to `b` that's on a stage `width` by
 * `height` pixels, with a margin, or nothing if none of it is. A line toward
 * a star the reader has nearly reached can run very far off the stage.
 */
function clip(a: number[], b: number[], width: number, height: number) {
  const margin = 20;
  let [from, to] = [0, 1];
  const d = [b[0] - a[0], b[1] - a[1]];
  for (const [axis, low, high] of [
    [0, -margin, width + margin],
    [1, -margin, height + margin],
  ]) {
    for (const [p, q] of [
      [-d[axis], a[axis] - low],
      [d[axis], high - a[axis]],
    ]) {
      if (p === 0) {
        if (q < 0) return undefined;
        continue;
      }
      const t = q / p;
      if (p < 0) from = Math.max(from, t);
      else to = Math.min(to, t);
    }
  }
  if (from >= to) return undefined;
  const at = (t: number) => [a[0] + d[0] * t, a[1] + d[1] * t];
  return [at(from), at(to)];
}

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

/** A photograph as a texture, made smaller if it's too big for the GPU. */
async function loadTexture(gl: WebGL2RenderingContext, src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const largest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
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
// Gaia measured it from Earth, made brighter or fainter by how much nearer
// or further the reader is, and compressed as the photograph's stretch
// compresses it.
const STAR_VERTEX = `#version 300 es
uniform mat4 viewProjection;
uniform vec3 eye;
uniform float fade;
// How many pixels of the screen one pixel of the photograph spans, for
// something as far away as the photograph is from Earth.
uniform float pixelsPerPixel;
uniform float largestPoint;
in vec3 position;
in float magnitude;
in vec3 tint;
out vec3 light;
out float coreLight;
out float haloLight;
out float core;
out float halo;
out float size;
void main() {
  gl_Position = viewProjection * vec4(position, 1.0);
  float magnitudeHere = magnitude + 5.0 * log(distance(position, eye) / length(position)) / log(10.0);
  float brightness = fade * pow(10.0, -0.4 * ${STRETCH} * (magnitudeHere - ${FULL_MAGNITUDE}));
  // A core or halo narrower than the screen can draw smoothly is drawn
  // wider, and fainter to keep the same total light.
  float wantedCore = ${CORE.toFixed(2)} * pixelsPerPixel;
  float wantedHalo = ${HALO.toFixed(2)} * pixelsPerPixel;
  core = max(wantedCore, ${SMALLEST.toFixed(2)});
  halo = max(wantedHalo, ${SMALLEST.toFixed(2)});
  coreLight = min(brightness * ${(1 - HALO_SHARE).toFixed(3)} * pow(wantedCore / core, 2.0), 1e5);
  haloLight = min(brightness * ${HALO_SHARE.toFixed(3)} * pow(wantedHalo / halo, 2.0), 1e5);
  // A star too faint to change a pixel's value isn't drawn at all.
  if ((coreLight + haloLight) * 255.0 < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  // Out to where the star's light falls below what the screen can show.
  float reach = max(
    core * sqrt(2.0 * log(max(coreLight * 255.0, 1.0))),
    halo * sqrt(2.0 * log(max(haloLight * 255.0, 1.0)))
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
in float core;
in float halo;
in float size;
out vec4 color;
void main() {
  vec2 offset = (gl_PointCoord - 0.5) * size;
  float r2 = dot(offset, offset);
  float profile = coreLight * exp(-r2 / (2.0 * core * core))
    + haloLight * exp(-r2 / (2.0 * halo * halo));
  // Light builds up toward white and stops there, as a bright star in a
  // stretched photograph fills its middle.
  float shown = 1.0 - exp(-profile);
  color = vec4(light * shown, 1.0);
}`;
