/** Draws a recording as a landscape with WebGL2: frequency across, time away from the reader, loudness as height. */
import { program, rgbOf } from "@/utils/webgl";
import type { HalfSize } from "./camera";
import type { FrequencyRange } from "./frequency-range";
import { loudestAtLines, type Loudness } from "./loudness";
import { RISE_SECONDS } from "./rise";
import {
  FAINTEST_LINE,
  HEIGHT_CURVE,
  LIGHT_AT_ENDS,
  LOUDEST_ADDS,
  SLOPES_ABOVE,
  SLOPES_BELOW,
} from "./surface";

export interface Moment {
  camera: Float32Array;
  size: HalfSize;
  /** The time at the landscape's near edge, and how many seconds it reaches back from there. */
  edge: number;
  span: number;
  /** The time being played, marked across the landscape. */
  playing: number;
  /** From 0, a landscape with crisp ends, to 1, one that rises at the near edge and fades in the distance. */
  running: number;
  /** From 0, lines that run across the frequencies, to 1, lines that run along time. */
  alongTime: number;
  /** The frequencies the reader has chosen. The rest are dim. */
  frequencies: FrequencyRange;
}

// As close together as the spectrogram tells sounds apart in time.
const SECONDS_PER_LINE = 0.05;
const MOST_LINES = 180;
const POINTS_ACROSS = 360;
const CORNERS_PER_PIECE = 6;
const CORNERS_PER_LINE = (POINTS_ACROSS - 1) * CORNERS_PER_PIECE;
const POINTS_PER_LINE_ALONG_TIME = 3;
const LINES_ALONG_TIME = POINTS_ACROSS / POINTS_PER_LINE_ALONG_TIME;
const LINE_SOFTNESS = 0.6;
// Lines along time closer together than this many pixels are dimmed, down to
// this much light and a share of their own. Matched by eye to the front view.
const CROWDED_WITHIN = 5;
const CROWDED_LIGHT = 0.1;
const CROWDED_SHARE = 0.2;
/** How bright the frequencies the reader has left out are, beside the rest. */
export const LEFT_OUT_LIGHT = 0.2;

const VERTEX = `#version 300 es
precision highp float;
// The loudest around each line, with lines lineStep apart and twice that.
uniform sampler2D finer, coarser;
uniform vec2 columnSeconds; // the time between columns in each
uniform mat4 camera;
uniform vec3 size;
uniform vec2 pixels;
uniform vec2 frequencies; // the lowest and highest chosen
uniform float seconds, edge, span, running, lineStep, fading;
uniform float firstLine, playing, reach, shown, alongTime, crowdedWithin;
uniform highp int kind; // 0 the ground, 1 the lines, 2 the playing line, 3 the lines along time
out float light;
out float loud;
out float fromLine;

float loudnessIn(sampler2D lines, float columnTime, float frequency, float time) {
  float across = (time / columnTime + 0.5) / float(textureSize(lines, 0).x);
  return texture(lines, vec2(across, 1.0 - frequency)).r;
}

// Changes from one to the other as every other line fades out.
float loudnessOf(float frequency, float time) {
  return mix(loudnessIn(finer, columnSeconds.x, frequency, time),
    loudnessIn(coarser, columnSeconds.y, frequency, time), fading);
}

// The lines along time skip some points, so each line, and the ground under it,
// takes the loudest of the points around it. A thin peak would otherwise fall
// between two lines and leave a gap in the ones behind it.
float loudnessAt(float frequency, float time) {
  float here = loudnessOf(frequency, time);
  if (alongTime == 0.0) return here;
  float apart = 1.0 / ${POINTS_ACROSS - 1}.0;
  float around = max(loudnessOf(frequency - apart, time), loudnessOf(frequency + apart, time));
  return mix(here, max(here, around), alongTime);
}

float endsAt(float frequency) {
  return smoothstep(0.0, ${SLOPES_BELOW}, frequency)
    * smoothstep(1.0, ${SLOPES_ABOVE}, frequency);
}

// Frequencies the reader has left out are dim, fading over a short way at each end.
float chosenAt(float frequency) {
  float below = smoothstep(frequencies.x - 0.012, frequencies.x, frequency);
  return below * (1.0 - smoothstep(frequencies.y, frequencies.y + 0.012, frequency));
}

vec4 placeOf(float frequency, float time, float loudHere) {
  float rise = mix(1.0, smoothstep(0.0, ${RISE_SECONDS}, edge - time), running);
  float height = pow(loudHere, ${HEIGHT_CURVE}) * rise * endsAt(frequency);
  float age = (edge - time) / span;
  return camera * vec4((frequency * 2.0 - 1.0) * size.x, height * size.y,
    size.z * (1.0 - 2.0 * age), 1.0);
}

// The frequency and time at a point of a line, counted from the line's start.
vec2 pointOn(int point) {
  if (kind == 3) {
    float frequency = float(gl_InstanceID * ${POINTS_PER_LINE_ALONG_TIME}) / ${POINTS_ACROSS - 1}.0;
    float time = (firstLine + float(point)) * lineStep;
    return vec2(frequency, clamp(time, max(0.0, edge - span), min(edge, seconds)));
  }
  float line = firstLine + float(gl_InstanceID);
  if (kind == 0) line += float(gl_VertexID % 2);
  return vec2(float(point) / ${POINTS_ACROSS - 1}.0, kind == 2 ? playing : line * lineStep);
}

// How much light a line keeps where the next line along time is close to it on
// the screen. Steep sides would otherwise fill in, as bright as their crests.
// Quiet sounds are faint already, so they keep theirs.
float uncrowdedAt(vec2 here, vec2 along) {
  float frequency = here.x + ${POINTS_PER_LINE_ALONG_TIME}.0 / ${POINTS_ACROSS - 1}.0;
  vec4 beside = placeOf(frequency, here.y, loudnessAt(frequency, here.y));
  vec2 apart = (beside.xy / beside.w - gl_Position.xy / gl_Position.w) * pixels / 2.0;
  float gap = abs(dot(apart, vec2(-along.y, along.x)));
  float crowding = 1.0 - min(1.0, gap / crowdedWithin);
  float strength = ${FAINTEST_LINE} + ${LOUDEST_ADDS} * loud;
  float kept = min(1.0, ${CROWDED_LIGHT} / strength + ${CROWDED_SHARE});
  return mix(1.0, kept, crowding);
}

void main() {
  // Each piece of a line is two triangles between neighboring points.
  int corner = gl_VertexID % ${CORNERS_PER_PIECE};
  bool atEnd = corner == 1 || corner == 2 || corner == 4;
  int point = kind == 0 ? gl_VertexID / 2
    : gl_VertexID / ${CORNERS_PER_PIECE} + (atEnd ? 1 : 0);
  vec2 here = pointOn(point);
  float frequency = here.x;
  float time = here.y;
  loud = loudnessAt(frequency, time);
  gl_Position = placeOf(frequency, time, loud);

  fromLine = 0.0;
  float uncrowded = 1.0;
  if (kind != 0) {
    vec2 there = pointOn(point + (atEnd ? -1 : 1));
    vec4 next = placeOf(there.x, there.y, loudnessAt(there.x, there.y));
    vec2 along = (next.xy / next.w - gl_Position.xy / gl_Position.w) * pixels;
    // A piece cut off at the landscape's edge can have no length.
    along = length(along) > 0.0 ? normalize(atEnd ? -along : along) : vec2(0.0);
    if (kind == 3) uncrowded = uncrowdedAt(here, along);
    fromLine = corner == 2 || corner == 4 || corner == 5 ? reach : -reach;
    gl_Position.xy += vec2(-along.y, along.x) * fromLine * 2.0 / pixels
      * gl_Position.w;
  }

  float age = (edge - time) / span;
  bool outside = age < 0.0 || age > 1.0 || time < 0.0 || time > seconds;
  light = outside ? 0.0 : uncrowded;
  light *= mix(1.0, smoothstep(1.0, 0.55, age), running);
  light *= mix(${LEFT_OUT_LIGHT}, 1.0, chosenAt(frequency));
  if (kind == 1 || kind == 3)
    light *= shown * mix(${LIGHT_AT_ENDS}, 1.0, endsAt(frequency));
  if (kind == 1) {
    // A new line fades in rather than appearing at the near edge.
    light *= mix(1.0, smoothstep(0.0, 0.15, edge - time), running);
    // Every other line fades out before the lines are drawn half as densely.
    if (mod(firstLine + float(gl_InstanceID), 2.0) > 0.5) light *= 1.0 - fading;
  }
}`;

// A line's brightness falls off smoothly to its sides. A hard-edged line this
// thin would flicker as it drifts from one row of pixels to the next.
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 color;
uniform float softness;
uniform highp int kind;
in float light;
in float loud;
in float fromLine;
out vec4 result;
void main() {
  float strength = kind == 2 ? 0.9 : ${FAINTEST_LINE} + ${LOUDEST_ADDS} * loud;
  float across = fromLine / softness;
  float alpha = strength * light * exp(-0.5 * across * across);
  result = vec4(color * alpha, alpha);
}`;

/** How many times the lines are thinned out to half as many, to show this many seconds. */
const levelFor = (span: number) =>
  Math.max(0, Math.log2(span / SECONDS_PER_LINE / MOST_LINES));
const stepAt = (level: number) => SECONDS_PER_LINE * 2 ** level;

/** The loudest around each line as a texture, with fewer columns if the graphics chip can't hold them all. */
function lineTexture(
  gl: WebGL2RenderingContext,
  loudness: Loudness,
  step: number,
): { texture: WebGLTexture; step: number } {
  const { lines, rows, values } = loudestAtLines(loudness, step);
  if (lines > gl.getParameter(gl.MAX_TEXTURE_SIZE))
    return lineTexture(gl, loudness, step * 2);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    lines,
    rows,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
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
  loudness: Loudness,
  seconds: number,
  colors: { ink: string; accent: string },
) {
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) return undefined;
  const { program: landscape, uniforms: at } = program(gl, VERTEX, FRAGMENT);
  gl.useProgram(landscape);
  const ink = rgbOf(colors.ink);
  const accent = rgbOf(colors.accent);
  const sparsest = Math.floor(levelFor(seconds)) + 1;
  const lineTextures = Array.from({ length: sparsest + 1 }, (_, level) =>
    lineTexture(gl, loudness, stepAt(level)),
  );
  gl.uniform1i(at("finer"), 0);
  gl.uniform1i(at("coarser"), 1);
  gl.uniform1f(at("seconds"), seconds);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);
  // Keeps each line in front of the ground it's drawn on.
  gl.polygonOffset(4, 4);

  return function draw(moment: Moment) {
    const { span, edge } = moment;
    const width = Math.round(canvas.clientWidth * devicePixelRatio);
    const height = Math.round(canvas.clientHeight * devicePixelRatio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const level = levelFor(span);
    const lineStep = stepAt(Math.floor(level));
    const [finer, coarser] = lineTextures.slice(Math.floor(level));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, finer.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, coarser.texture);
    gl.uniform2f(at("columnSeconds"), finer.step, coarser.step);
    const firstLine = Math.max(0, Math.floor((edge - span) / lineStep));
    const lines = Math.ceil(Math.min(edge, seconds) / lineStep) - firstLine;

    gl.uniformMatrix4fv(at("camera"), false, moment.camera);
    gl.uniform3fv(at("size"), moment.size);
    gl.uniform1f(at("edge"), edge);
    gl.uniform1f(at("span"), span);
    gl.uniform1f(at("running"), moment.running);
    gl.uniform1f(at("alongTime"), moment.alongTime);
    gl.uniform1f(at("lineStep"), lineStep);
    gl.uniform1f(at("fading"), level % 1);
    gl.uniform1f(at("firstLine"), firstLine);
    gl.uniform1f(at("playing"), moment.playing);
    gl.uniform2f(
      at("frequencies"),
      moment.frequencies.low,
      moment.frequencies.high,
    );
    gl.uniform3fv(at("color"), ink);
    const pixelRatio = Math.max(1, devicePixelRatio);
    const softness = LINE_SOFTNESS * pixelRatio;
    gl.uniform2f(at("pixels"), width, height);
    gl.uniform1f(at("softness"), softness);
    gl.uniform1f(at("reach"), softness * 3);
    gl.uniform1f(at("crowdedWithin"), CROWDED_WITHIN * pixelRatio);

    if (lines > 0) {
      // The ground is drawn only as depth, so ridges hide what's behind them
      // and the sky still shows through.
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(false, false, false, false);
      gl.uniform1i(at("kind"), 0);
      gl.drawArraysInstanced(
        gl.TRIANGLE_STRIP,
        0,
        POINTS_ACROSS * 2,
        Math.max(0, lines - 1),
      );
      gl.colorMask(true, true, true, true);
      gl.depthMask(false);
      if (moment.alongTime < 1) {
        gl.uniform1i(at("kind"), 1);
        gl.uniform1f(at("shown"), 1 - moment.alongTime);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, CORNERS_PER_LINE, lines);
      }
      if (moment.alongTime > 0) {
        gl.uniform1i(at("kind"), 3);
        gl.uniform1f(at("shown"), moment.alongTime);
        gl.drawArraysInstanced(
          gl.TRIANGLES,
          0,
          lines * CORNERS_PER_PIECE,
          LINES_ALONG_TIME,
        );
      }
    }

    gl.uniform3fv(at("color"), accent);
    gl.uniform1i(at("kind"), 2);
    gl.drawArrays(gl.TRIANGLES, 0, CORNERS_PER_LINE);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
  };
}
