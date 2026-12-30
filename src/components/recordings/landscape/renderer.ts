/** Draws a recording as a landscape with WebGL2: frequency across, time away from the reader, loudness as height. */
import { program, rgbOf } from "@/utils/webgl";
import { distancesOf, type Angles, type HalfSize } from "./camera";
import { depthScaleOf } from "./depth-scale";
import { depthTexture } from "./depth-texture";
import type { FrequencyRange } from "./frequency-range";
import type { Light } from "./light";
import { LOOK } from "./look";
import { outlineWidthIn } from "./outline-width";
import { CORNERS_PER_PIECE, FRAGMENT, POINTS_ACROSS, VERTEX } from "./shaders";
import { thickestHaze, wayToLamp, wayToReader } from "./shading";
import type { Grid } from "./smoothing";
import {
  COLUMNS_BEFORE_THINNING,
  SECONDS_PER_COLUMN,
  soundGrid,
} from "./sound-grid";

export interface Moment {
  angles: Angles;
  camera: Float32Array;
  size: HalfSize;
  /** The time at the landscape's near edge, and how many seconds it reaches back from there. */
  edge: number;
  span: number;
  /** The time being played, marked across the landscape. */
  playing: number;
  /** From 0, the whole recording, which slopes down at both ends, to 1, the last few seconds played, which rise at the near edge and fade in the distance. */
  running: number;
  /** The frequencies the reader has chosen. The rest are dim. */
  frequencies: FrequencyRange;
}

const LINE_SOFTNESS = 0.55;
// A phone with a finer screen would draw over twice as much for hardly any more
// detail.
const FINEST_PIXEL_RATIO = 2;
const [FINER, COARSER, DEPTHS] = [0, 1, 2];

/** How many times the columns are thinned out to half as many, to show this many seconds. */
const levelFor = (span: number) =>
  Math.max(0, Math.log2(span / SECONDS_PER_COLUMN / COLUMNS_BEFORE_THINNING));

/** The sounds as a texture, with fewer columns if the graphics chip can't hold them all. */
function soundTexture(
  gl: WebGL2RenderingContext,
  rounded: Grid,
  level: number,
) {
  let every = 2 ** level;
  const widest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  while (rounded.columns / every + 1 > widest) every *= 2;
  const { columns, rows, step, values } = soundGrid(rounded, every);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RG16F,
    columns,
    rows,
    0,
    gl.RG,
    gl.FLOAT,
    values,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, step };
}

/** Returns how to draw a moment, or nothing if the browser has no WebGL2. */
export function createRenderer(
  canvas: HTMLCanvasElement,
  rounded: Grid,
  seconds: number,
  light: Light,
  accent: string,
) {
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) return undefined;
  const { program: landscape, uniforms: at } = program(gl, VERTEX, FRAGMENT);
  gl.useProgram(landscape);
  const sounds = Array.from(
    { length: Math.floor(levelFor(seconds)) + 2 },
    (_, level) => soundTexture(gl, rounded, level),
  );
  const fillDepths = depthTexture(gl, DEPTHS);
  gl.uniform1i(at("finer"), FINER);
  gl.uniform1i(at("coarser"), COARSER);
  gl.uniform1i(at("depths"), DEPTHS);
  gl.uniform1f(at("seconds"), seconds);
  gl.uniform3fv(at("bright"), rgbOf(light.bright));
  gl.uniform3fv(at("dim"), rgbOf(light.dim));
  gl.uniform3fv(at("quiet"), rgbOf(light.quiet));
  gl.uniform3fv(at("shadow"), rgbOf(light.shadow));
  gl.uniform3fv(at("haze"), rgbOf(light.haze.color));
  gl.uniform3fv(at("playingLine"), rgbOf(light.playingLine ?? accent));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  // Keeps the line for the time being played in front of the surface it's on.
  gl.polygonOffset(4, 4);

  return function draw(moment: Moment) {
    const { angles, camera, span, edge, frequencies } = moment;
    const pixelRatio = Math.min(
      FINEST_PIXEL_RATIO,
      Math.max(1, devicePixelRatio),
    );
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const level = levelFor(span);
    const [finer, coarser] = sounds.slice(Math.floor(level));
    gl.activeTexture(gl.TEXTURE0 + FINER);
    gl.bindTexture(gl.TEXTURE_2D, finer.texture);
    gl.activeTexture(gl.TEXTURE0 + COARSER);
    gl.bindTexture(gl.TEXTURE_2D, coarser.texture);
    gl.uniform2f(at("columnSeconds"), finer.step, coarser.step);
    gl.uniform1f(at("fading"), level % 1);
    const columnStep = SECONDS_PER_COLUMN * 2 ** Math.floor(level);
    const firstColumn = Math.floor(Math.max(0, edge - span) / columnStep);
    const columns =
      Math.ceil(Math.min(edge, seconds) / columnStep) - firstColumn;
    gl.uniform1f(at("columnStep"), columnStep);
    gl.uniform1f(at("firstColumn"), firstColumn);

    gl.uniformMatrix4fv(at("camera"), false, camera);
    gl.uniform3fv(at("size"), moment.size);
    gl.uniform1f(at("edge"), edge);
    gl.uniform1f(at("span"), span);
    gl.uniform1f(at("running"), moment.running);
    gl.uniform1f(at("playing"), moment.playing);
    gl.uniform2f(at("frequencies"), frequencies.low, frequencies.high);
    gl.uniform2f(at("pixels"), width, height);
    gl.uniform1f(at("softness"), LINE_SOFTNESS * pixelRatio);
    gl.uniform1f(at("reach"), LINE_SOFTNESS * pixelRatio * 3);
    gl.uniform3fv(at("lampWay"), wayToLamp(angles));
    gl.uniform3fv(at("readerWay"), wayToReader(angles));
    const { nearest, farthest } = distancesOf(camera, moment.size);
    gl.uniform2f(at("distances"), nearest, farthest);
    gl.uniform1f(at("mostHaze"), thickestHaze(light.haze.most, angles));
    gl.uniform1f(at("depthScale"), depthScaleOf(camera));
    gl.uniform1f(
      at("outlineWidth"),
      outlineWidthIn(canvas.clientWidth, LOOK.outlineWidth) * pixelRatio,
    );

    gl.uniform1i(at("isPlayingLine"), 0);
    const drawSurface = () =>
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, POINTS_ACROSS * 2, columns);
    if (columns > 0 && width > 0 && height > 0) {
      // Before the offset is on, since a pixel is compared with its own depth.
      fillDepths(width, height, drawSurface);
      // Drawn once for its depth alone, so its light is only worked out where
      // nothing is in front of it.
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(false, false, false, false);
      drawSurface();
      gl.colorMask(true, true, true, true);
      drawSurface();
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    gl.uniform1i(at("isPlayingLine"), 1);
    gl.drawArrays(gl.TRIANGLES, 0, (POINTS_ACROSS - 1) * CORNERS_PER_PIECE);
  };
}
