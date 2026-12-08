/**
 * How a star is drawn: how bright it is, how far its light reaches and its
 * color. The star shader draws it on the GPU, and `reachOf` repeats the
 * shader's sums, since WebGL can't say what it drew where. Both read the
 * numbers below, so they always agree.
 */
import { NO_COLOR, type Stars } from "@/utils/stars";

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

/** Each star's vertex holds where it is, its magnitude and its tint. */
export const STAR_ATTRIBUTES: [string, number][] = [
  ["position", 3],
  ["magnitude", 1],
  ["tint", 3],
];
export const FLOATS_PER_STAR = 7;

/** The stars' vertices, each star placed by `place` at its distance. */
export function starVertices(
  stars: Stars,
  place: (x: number, y: number, distance: number) => number[],
) {
  const vertices = new Float32Array(stars.count * FLOATS_PER_STAR);
  for (let i = 0; i < stars.count; i++) {
    const [r, g, b] = tint(stars.color[i]);
    vertices.set(
      [
        ...place(stars.x[i], stars.y[i], stars.distance[i]),
        stars.magnitude[i] / 1000,
        r,
        g,
        b,
      ],
      i * FLOATS_PER_STAR,
    );
  }
  return vertices;
}

/**
 * How far a star's light reaches on the stage, in pixels, as the star shader
 * draws it once the drawn stars have faded in: out to where it's fainter than
 * `faintest`, from 0 to 1, or 0 if even its middle is. `pixelsPerPixel` and
 * `screenPixel` are the shader's uniforms of the same names.
 */
export function reachOf(
  vertices: Float32Array,
  star: number,
  eye: number[],
  pixelsPerPixel: number,
  screenPixel: number,
  faintest: number,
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
  const brightness =
    10 ** (-0.4 * STRETCH * (vertices[at + 3] - FULL_MAGNITUDE)) * closer ** 2;
  const gained = Math.max(1 - 1 / closer ** 2, 0);
  let reach = 0;
  let light = 0;
  for (const [wanted, share, falloff] of [
    [CORE * pixelsPerPixel, 1 - HALO_SHARE, 0],
    [HALO * pixelsPerPixel, HALO_SHARE, 0],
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

// Each star is a point as wide as its light reaches. Its brightness is how
// Gaia measured it from Earth, compressed as the photograph's stretch
// compresses it, then made brighter by how much nearer the reader is.
export const STAR_VERTEX = `#version 300 es
uniform mat4 viewProjection;
uniform vec3 eye;
uniform float fade;
// How many pixels of the canvas one pixel of the photograph spans, for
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
