/** Draws the 3D view with WebGL2: the photograph, flat at the object's distance, the distant lights on it, and each star. */
import type { Matrix } from "@/utils/sky/chart";
import { FARTHEST_SAVED } from "@/utils/stars";
import { program, rgbOf } from "@/utils/webgl";
import { inRadians } from "../shared/outline";
import type { Shot } from "./arrival";
import { placedOnCanvas, type StageOnCanvas } from "./stage-on-canvas";
import {
  FLOATS_PER_STAR,
  STAR_ATTRIBUTES,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from "../shared/star-light";

/** The canvas's WebGL2 context, or an error the viewer shows the reader. */
export function webgl2On(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (gl) return gl;
  // Named so the viewer shows this message to the reader as it is.
  const unsupported = new Error("This browser can’t show the 3D view.");
  unsupported.name = "UnsupportedError";
  throw unsupported;
}

/**
 * A photograph as a texture, at most `longest` pixels on its longer side,
 * and made smaller if it's too big for the GPU.
 */
export async function loadTexture(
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

/** What a frame is drawn from: what the view shows and how large things are. */
export interface Frame extends Shot {
  /** How far the view reaches above and below its middle, per unit of distance. */
  tanHalf: number;
  /** How many pixels of the canvas one pixel of the photograph spans, at the photograph's distance from Earth. */
  pixelsPerPixel: number;
  /** How much stars right beside the reader are dimmed, from 0 to 1. */
  dimsBeside: number;
  /** The chosen star's place in the list of stars, or -1. */
  chosen: number;
  /**
   * During the trip in from the ground, where it moves the view from Earth
   * to on the stage, in CSS pixels from the stage's middle.
   */
  screen?: Matrix;
  /** Where the stage is on the canvas, which reaches past it under the viewer's bars and panel. */
  stage: StageOnCanvas;
}

export function createRenderer(
  gl: WebGL2RenderingContext,
  {
    photograph,
    starless,
    width,
    height,
    stars,
    distantLights,
    background,
  }: {
    /** The photograph with its stars, and the starless one. */
    photograph: WebGLTexture;
    starless: WebGLTexture;
    /** The photograph's size in pixels. */
    width: number;
    height: number;
    /** The stars' vertices. */
    stars: Float32Array;
    /** The distant lights' vertices, placed by the photograph's pixels. */
    distantLights: Float32Array;
    /** The color around the photograph, as a CSS color. */
    background: string;
  },
) {
  // prettier-ignore
  const photoVertices = new Float32Array([
    0, 0,
    width, 0,
    0, height,
    width, height,
  ]);
  const starCount = stars.length / FLOATS_PER_STAR;
  const distantLightCount = distantLights.length / FLOATS_PER_STAR;
  const [red, green, blue] = rgbOf(background);

  const photoProgram = program(gl, PHOTO_VERTEX, PHOTO_FRAGMENT);
  const starProgram = program(gl, STAR_VERTEX, STAR_FRAGMENT);
  const photoShape = shape(gl, photoProgram.program, photoVertices, [
    ["pixel", 2],
  ]);
  const starShape = shape(gl, starProgram.program, stars, STAR_ATTRIBUTES);
  const distantLightShape = shape(
    gl,
    starProgram.program,
    distantLights,
    STAR_ATTRIBUTES,
  );
  const largestPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];

  function draw({
    fade,
    eye,
    toward,
    tanHalf,
    photo,
    headed,
    pixelsPerPixel,
    dimsBeside,
    chosen,
    screen,
    stage,
  }: Frame) {
    const canvas = gl.canvas as HTMLCanvasElement;
    const placed = placedOnCanvas(
      stage,
      canvas.clientWidth,
      canvas.clientHeight,
    );
    const onCanvas = screen
      ? multiply(
          placed,
          movedOnStage(screen, stage.clientWidth, stage.clientHeight),
        )
      : placed;
    const viewProjection = multiply(
      onCanvas,
      multiply(
        perspective(tanHalf, stage.width / stage.height, toward),
        lookingFrom(eye),
      ),
    );
    const photoProjection = multiply(onCanvas, flatOnStage(photo, stage));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(red, green, blue, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.disable(gl.BLEND);
    gl.useProgram(photoProgram.program);
    gl.uniformMatrix4fv(
      photoProgram.uniforms("onCanvas"),
      false,
      photoProjection,
    );
    gl.uniform2f(photoProgram.uniforms("size"), width, height);
    gl.uniform1f(photoProgram.uniforms("fade"), fade);
    gl.uniform1f(photoProgram.uniforms("dim"), headed?.dim ?? 0);
    if (headed) {
      const { x, y, rx, ry, rotation } = inRadians(headed.outline);
      gl.uniform4f(photoProgram.uniforms("outline"), x, y, rx, ry);
      gl.uniform2f(
        photoProgram.uniforms("turn"),
        Math.cos(rotation),
        Math.sin(rotation),
      );
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, photograph);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, starless);
    gl.uniform1i(photoProgram.uniforms("photograph"), 0);
    gl.uniform1i(photoProgram.uniforms("starless"), 1);
    gl.bindVertexArray(photoShape);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    if (fade > 0) drawStars();
    // The chosen star is drawn wherever it is, so its ring never circles
    // nothing.
    if (fade > 0 && chosen >= 0 && chosen < starCount) {
      useStars();
      gl.drawArrays(gl.POINTS, chosen, 1);
    }

    // Seen from the photograph's own origin, a distant light is as bright as
    // from Earth wherever the reader is, and it grows with the photograph.
    function useDistantLights() {
      gl.useProgram(starProgram.program);
      gl.uniform1f(starProgram.uniforms("dimsBeside"), 0);
      useLights(
        distantLightShape,
        photoProjection,
        [0, 0, 0],
        canvas.width / canvas.clientWidth / photo.scale,
      );
    }

    function useStars() {
      useLights(starShape, viewProjection, eye, pixelsPerPixel);
      gl.uniform1f(starProgram.uniforms("dimsBeside"), dimsBeside);
    }

    function useLights(
      lights: WebGLVertexArrayObject,
      projection: Float32Array,
      from: number[],
      canvasPixelsPerPixel: number,
    ) {
      // Each star brightens what's behind it by its share of the room left
      // before white, as the measured stars on the photograph do.
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.useProgram(starProgram.program);
      gl.uniformMatrix4fv(
        starProgram.uniforms("viewProjection"),
        false,
        projection,
      );
      gl.uniform3fv(starProgram.uniforms("eye"), from);
      gl.uniform1f(starProgram.uniforms("fade"), fade);
      gl.uniform1f(
        starProgram.uniforms("pixelsPerPixel"),
        canvasPixelsPerPixel,
      );
      gl.uniform1f(
        starProgram.uniforms("screenPixel"),
        window.devicePixelRatio,
      );
      gl.uniform1f(starProgram.uniforms("largestPoint"), largestPoint);
      gl.bindVertexArray(lights);
    }

    // Stars are drawn only over the photograph, since the dark past its edges
    // is sky that wasn't photographed.
    function drawStars() {
      gl.enable(gl.SCISSOR_TEST);
      scissorTo(photo, stage);
      useDistantLights();
      gl.drawArrays(gl.POINTS, 0, distantLightCount);
      useStars();
      const split = chosen >= 0 && chosen < starCount ? chosen : starCount;
      gl.drawArrays(gl.POINTS, 0, split);
      if (split < starCount)
        gl.drawArrays(gl.POINTS, split + 1, starCount - split - 1);
      gl.disable(gl.SCISSOR_TEST);
    }
  }

  function scissorTo({ x, y, scale }: Shot["photo"], stage: StageOnCanvas) {
    const canvas = gl.canvas as HTMLCanvasElement;
    const ratio = canvas.width / canvas.clientWidth;
    const across = (at: number) =>
      ((at - x) / scale + stage.left + stage.clientWidth / 2) * ratio;
    const down = (at: number) =>
      ((at - y) / scale + stage.top + stage.clientHeight / 2) * ratio;
    const left = Math.max(0, Math.floor(across(0)));
    const right = Math.min(canvas.width, Math.ceil(across(width)));
    const top = Math.max(0, Math.floor(down(0)));
    const bottom = Math.min(canvas.height, Math.ceil(down(height)));
    // WebGL counts rows up from the bottom of the canvas.
    gl.scissor(
      left,
      canvas.height - bottom,
      Math.max(0, right - left),
      Math.max(0, bottom - top),
    );
  }

  return { draw };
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
function lookingFrom(eye: number[]) {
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
 * the view, per unit of distance, shifted rather than turned so that what's
 * `toward` stays in the middle and the photograph stays a flat rectangle
 * facing the reader. Nothing nearer than a tenth of a light-year is shown.
 */
function perspective(tanHalf: number, aspect: number, toward: number[]) {
  const near = 0.1;
  const far = 2 * FARTHEST_SAVED;
  const f = 1 / tanHalf;
  const shiftX = (f / aspect) * toward[0];
  const shiftY = -f * toward[1];
  // prettier-ignore
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    shiftX, shiftY, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
}

/** The matrix that lays the photograph flat on the stage, from its own pixels. */
function flatOnStage(
  { x, y, scale }: Shot["photo"],
  { clientWidth, clientHeight }: StageOnCanvas,
) {
  const across = 2 / scale / clientWidth;
  const down = -2 / scale / clientHeight;
  // prettier-ignore
  return [
    across, 0, 0, 0,
    0, down, 0, 0,
    0, 0, 1, 0,
    -x * across, -y * down, 0, 1,
  ];
}

/**
 * The matrix that moves what's drawn by `screen`, a transform of CSS pixels
 * from the middle of a canvas `width` by `height` CSS pixels, with y down,
 * as clip space measures it, with y up.
 */
function movedOnStage(
  [a, b, c, d, e, f]: Matrix,
  width: number,
  height: number,
) {
  // prettier-ignore
  return [
    a, (-b * width) / height, 0, 0,
    (-c * height) / width, d, 0, 0,
    0, 0, 1, 0,
    (2 * e) / width, (-2 * f) / height, 0, 1,
  ];
}

/** Two 4×4 matrices multiplied, column by column, as WebGL stores them. */
function multiply(a: ArrayLike<number>, b: ArrayLike<number>) {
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
uniform mat4 onCanvas;
uniform vec2 size;
in vec2 pixel;
out vec2 at;
void main() {
  at = pixel / size;
  gl_Position = onCanvas * vec4(pixel, 0.0, 1.0);
}`;

// Away from the object the reader is headed to, the photograph dims to this
// share of its brightness, starting inside the object's outline and reaching
// it this many times as far out. Chosen by eye on IC 410, whose clouds run on
// into the rest of the photograph.
const DIMMED = 0.3;
const DIM_FROM = 0.8;
const DIM_TO = 2.2;

const PHOTO_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 outline;
uniform vec2 turn;
uniform float dim;
uniform sampler2D photograph;
uniform sampler2D starless;
uniform float fade;
in vec2 at;
out vec4 color;
void main() {
  color = mix(texture(photograph, at), texture(starless, at), fade);
  if (dim > 0.0) {
    vec2 off = at * size - outline.xy;
    vec2 along = vec2(dot(off, turn), dot(off, vec2(-turn.y, turn.x)));
    float farOut = length(along / outline.zw);
    float dimmed = dim * smoothstep(${DIM_FROM.toFixed(2)}, ${DIM_TO.toFixed(2)}, farOut);
    color.rgb *= mix(1.0, ${DIMMED.toFixed(2)}, dimmed);
  }
}`;
