/** How a star is drawn: its brightness, how far its light reaches and its color. */
import {
  NO_COLOR,
  STRETCH,
  type DistantLight,
  type PhotographedStar,
  type Stars,
} from "@/utils/stars";

// Measured on the Rosette's processed photograph: a narrow core and a faint
// wide halo, matched to each star's total light.
const CORE = 1.7; // the core's size, in pixels of the photograph
const HALO = 5.7; // the halo's size, in pixels of the photograph
const HALO_SHARE = 0.1; // the share of a star's light in the halo
const FULL_MAGNITUDE = 12.7; // how bright a star must be to fill its core
// How a star of magnitude 13 measures on the Rosette's photograph. Stars on
// another photograph are drawn brighter or fainter, and wider or narrower, by
// how its own stars measure against this, since a different camera, filters
// or processing can show the same star very differently.
export const ROSETTE_STAR: PhotographedStar = { peak: 1.028, spread: 38.3 };
// The narrowest a star is drawn, in pixels of the screen, so it doesn't
// flicker as it moves between pixels.
const SMALLEST = 0.6;
// The glow a star gains as the reader comes closer.
// Chosen by eye so the stars passed closest grow 20 to 50 pixels across.
const GLOW = 2; // the size of the glow's middle, in pixels of the screen
const GLOW_SHARE = 0.003; // the glow's share of the light the star has gained
const GLOW_FALLOFF = 1; // how quickly the glow fades away from the star

// On a flight, a star dims once the reader has this share or less of the way
// from Earth to it left, down to nothing at the smaller share. Less than a
// flight leaves before the star it goes to.
const BESIDE = 0.25;
const BESIDE_GONE = 0.03;

// Only stars drawn at least this bright (0 to 1) can be chosen, and the edge
// of a star's light is where it becomes fainter. With fainter stars, a field
// as crowded as the Milky Way would leave no empty sky to drag from.
export const NOTICEABLE = 0.1;

/**
 * Each star's vertex holds where it is, how bright its middle is from Earth,
 * how wide its light is drawn compared with the Rosette's stars, and its tint.
 */
export const STAR_ATTRIBUTES: [string, number][] = [
  ["position", 3],
  ["brightnessAtEarth", 1],
  ["width", 1],
  ["tint", 3],
];
export const FLOATS_PER_STAR = 8;

/**
 * The stars' vertices, each star placed by `place` at its distance and drawn
 * as the photograph shows its stars.
 */
export function starVertices(
  stars: Stars,
  place: (x: number, y: number, distance: number) => number[],
) {
  const vertices = new Float32Array(stars.count * FLOATS_PER_STAR);
  for (let i = 0; i < stars.count; i++) {
    vertices.set(
      [
        ...place(stars.x[i], stars.y[i], stars.distance[i]),
        ...lightAtEarth(stars, i),
        ...tint(stars.color[i]),
      ],
      i * FLOATS_PER_STAR,
    );
  }
  return vertices;
}

/** The distant lights' vertices, each drawn like a star but placed by its pixel of the photograph, which it stays on. */
export const distantLightVertices = (
  lights: DistantLight[],
  photographed: PhotographedStar,
) =>
  new Float32Array(
    lights.flatMap(({ x, y, magnitude, color }) => [
      x,
      y,
      0,
      ...lightOf(photographed, magnitude),
      ...tint(color === undefined ? NO_COLOR : color * 1000),
    ]),
  );

/** How bright a star's middle is from Earth, and how wide its light is drawn compared with the Rosette's stars. */
function lightAtEarth(stars: Stars, star: number) {
  return lightOf(stars.photographed, stars.magnitude[star] / 1000);
}

/** How bright the middle of a star of Gaia magnitude `magnitude` is, and how wide its light is drawn, on a photograph that shows its stars as `photographed`. */
export function lightOf({ peak, spread }: PhotographedStar, magnitude: number) {
  return [
    (peak / ROSETTE_STAR.peak) *
      10 ** (-0.4 * STRETCH * (magnitude - FULL_MAGNITUDE)),
    Math.sqrt(spread / ROSETTE_STAR.spread),
  ];
}

/**
 * A star's core and halo, drawn `pixelsPerPixel` times the photograph's size:
 * each one's light at its middle and its size, in pixels, as the star shader
 * draws them from Earth.
 */
export function coreAndHalo(
  brightness: number,
  width: number,
  pixelsPerPixel: number,
) {
  return [
    [CORE, 1 - HALO_SHARE],
    [HALO, HALO_SHARE],
  ].map(([size, share]) => {
    const wanted = size * width * pixelsPerPixel;
    const drawn = Math.max(wanted, SMALLEST);
    return { light: brightness * share * (wanted / drawn) ** 2, size: drawn };
  });
}

/**
 * How far a star's light reaches on the photograph as it was taken, out to
 * where it's fainter than `faintest`, in pixels of the screen, with the
 * photograph shown `scale` times its size.
 */
export function reachOnPhotograph(
  stars: Stars,
  star: number,
  scale: number,
  faintest: number,
) {
  const vertex = new Float32Array(FLOATS_PER_STAR);
  vertex.set([0, 0, 1, ...lightAtEarth(stars, star)]);
  return reachOf(vertex, 0, [0, 0, 0], scale, 1, faintest);
}

// A ring goes around a star's noticeable light, the part a click chooses it
// by, rather than its faint edge, which can't be seen against the nebula.
// Sizes are in pixels of the screen.
const RING = 6;
const RING_GAP = 3;

/** The radius of the ring around a star whose noticeable light reaches `reach` pixels of the screen. */
export const starRingRadius = (reach: number) =>
  Math.max(RING, reach + RING_GAP);

/**
 * How far a star's light reaches on the stage, in pixels, out to where it's
 * fainter than `faintest` (0 to 1), or 0 if even its middle is. It repeats
 * the star shader's sums, since WebGL can't say what it drew where.
 */
export function reachOf(
  vertices: Float32Array,
  star: number,
  eye: number[],
  pixelsPerPixel: number,
  screenPixel: number,
  faintest: number,
  dimsBeside = 0,
) {
  const edge = Math.max(faintest, 1 / 255);
  const at = star * FLOATS_PER_STAR;
  const position = vertices.subarray(at, at + 3);
  const fromEye = Math.hypot(
    position[0] - eye[0],
    position[1] - eye[1],
    position[2] - eye[2],
  );
  const closer = Math.hypot(...position) / fromEye;
  const near = Math.min(
    1,
    Math.max(0, (1 / closer - BESIDE_GONE) / (BESIDE - BESIDE_GONE)),
  );
  const dimmed = 1 - dimsBeside * (1 - near * near * (3 - 2 * near));
  const brightness = dimmed * vertices[at + 3] * closer ** 2;
  const width = vertices[at + 4];
  const gained = Math.max(1 - 1 / closer ** 2, 0);
  let reach = 0;
  let light = 0;
  for (const [wanted, share, falloff] of [
    [CORE * width * pixelsPerPixel, 1 - HALO_SHARE, 0],
    [HALO * width * pixelsPerPixel, HALO_SHARE, 0],
    [GLOW * screenPixel, GLOW_SHARE * gained, GLOW_FALLOFF],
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
  return light < faintest ? 0 : reach / screenPixel;
}

/**
 * A star's color from Gaia's blue minus red (BP − RP), roughly as a camera
 * shows it: blue-white for hot stars, through white, to orange for cool and
 * reddened ones. Kept pale, as the photograph's stars are.
 */
export function tint(color: number): [number, number, number] {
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

// Each star is a point as wide as its light reaches.
export const STAR_VERTEX = `#version 300 es
uniform mat4 viewProjection;
uniform vec3 eye;
uniform float fade;
uniform float dimsBeside;
// How many pixels of the canvas one pixel of the photograph spans, for
// something as far away as the photograph is from Earth.
uniform float pixelsPerPixel;
// How many pixels of the canvas one pixel of the page spans.
uniform float screenPixel;
uniform float largestPoint;
in vec3 position;
in float brightnessAtEarth;
in float width;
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
  float beside = 1.0 - smoothstep(${BESIDE_GONE.toFixed(2)}, ${BESIDE.toFixed(2)}, 1.0 / closer);
  float brightness = fade * brightnessAtEarth * closer * closer * (1.0 - dimsBeside * beside);
  // A core or halo narrower than the screen can draw smoothly is drawn
  // wider, and fainter to keep the same total light.
  float wantedCore = ${CORE.toFixed(2)} * width * pixelsPerPixel;
  float wantedHalo = ${HALO.toFixed(2)} * width * pixelsPerPixel;
  core = max(wantedCore, ${SMALLEST.toFixed(2)});
  halo = max(wantedHalo, ${SMALLEST.toFixed(2)});
  coreLight = min(brightness * ${(1 - HALO_SHARE).toFixed(3)} * pow(wantedCore / core, 2.0), 1e5);
  haloLight = min(brightness * ${HALO_SHARE.toFixed(3)} * pow(wantedHalo / halo, 2.0), 1e5);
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

export const STAR_FRAGMENT = `#version 300 es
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
