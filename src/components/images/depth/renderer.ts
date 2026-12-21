/** Draws the 3D view with WebGL2: the photograph, flat at the object's distance, and each star. */
import type { Matrix } from "@/utils/sky/chart";
import { FARTHEST_SAVED } from "@/utils/stars";
import type { Crop } from "./object-trip";
import type { Edges } from "./projection";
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

// A CSS color's red, green and blue from 0 to 1, as WebGL takes them. A
// canvas works them out from any color the page can use, such as oklch.
function rgbOf(color: string) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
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

/** What a frame is drawn from: where the reader is and how large things are. */
export interface Frame {
  /** How far the photograph with its stars has faded to the starless one with the drawn stars, from 0 to 1. */
  fade: number;
  eye: number[];
  aim: number[];
  /** How far the view reaches above and below its middle, per unit of distance. */
  tanHalf: number;
  /** How many pixels of the canvas one pixel of the photograph spans, at the photograph's distance from Earth. */
  pixelsPerPixel: number;
  edges: Edges;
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
    onPlane,
    crop,
    stars,
    background,
  }: {
    /** The photograph with its stars, and the starless one. */
    photograph: WebGLTexture;
    starless: WebGLTexture;
    /** The photograph's size in pixels, and where a pixel of it lies in space. */
    width: number;
    height: number;
    onPlane: (x: number, y: number) => number[];
    /** The part of the photographs to draw, when it's cut from larger ones. */
    crop?: Crop;
    /** The stars' vertices. */
    stars: Float32Array;
    /** The color around the photograph, as a CSS color. */
    background: string;
  },
) {
  const corners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ];
  const { left = 0, top = 0 } = crop ?? {};
  const whole = crop?.photograph ?? { width, height };
  const photoVertices = new Float32Array(
    corners.flatMap(([x, y]) => [
      ...onPlane(x, y),
      (left + x) / whole.width,
      (top + y) / whole.height,
    ]),
  );
  const starCount = stars.length / FLOATS_PER_STAR;
  const [red, green, blue] = rgbOf(background);

  const photoProgram = program(gl, PHOTO_VERTEX, PHOTO_FRAGMENT);
  const starProgram = program(gl, STAR_VERTEX, STAR_FRAGMENT);
  const photoShape = shape(gl, photoProgram.program, photoVertices, [
    ["position", 3],
    ["corner", 2],
  ]);
  const starShape = shape(gl, starProgram.program, stars, STAR_ATTRIBUTES);
  const largestPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];

  function draw({
    fade,
    eye,
    aim,
    tanHalf,
    pixelsPerPixel,
    edges,
    chosen,
    screen,
    stage,
  }: Frame) {
    const canvas = gl.canvas as HTMLCanvasElement;
    const { width, height } = canvas;
    const fromEarth = multiply(
      perspective(tanHalf, stage.width / stage.height, eye, aim),
      lookingFrom(eye),
    );
    const onStage = screen
      ? multiply(
          movedOnStage(screen, stage.clientWidth, stage.clientHeight),
          fromEarth,
        )
      : fromEarth;
    const viewProjection = multiply(
      placedOnCanvas(stage, canvas.clientWidth, canvas.clientHeight),
      onStage,
    );

    gl.viewport(0, 0, width, height);
    gl.clearColor(red, green, blue, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.disable(gl.BLEND);
    gl.useProgram(photoProgram.program);
    gl.uniformMatrix4fv(
      photoProgram.uniforms("viewProjection"),
      false,
      viewProjection,
    );
    gl.uniform1f(photoProgram.uniforms("fade"), fade);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, photograph);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, starless);
    gl.uniform1i(photoProgram.uniforms("photograph"), 0);
    gl.uniform1i(photoProgram.uniforms("starless"), 1);
    gl.bindVertexArray(photoShape);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!(fade > 0)) return;
    gl.enable(gl.BLEND);
    // Each star brightens what's behind it by its share of the room left
    // before white, as the measured stars on the photograph do.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(starProgram.program);
    gl.uniformMatrix4fv(
      starProgram.uniforms("viewProjection"),
      false,
      viewProjection,
    );
    gl.uniform3fv(starProgram.uniforms("eye"), eye);
    gl.uniform1f(starProgram.uniforms("fade"), fade);
    gl.uniform1f(starProgram.uniforms("pixelsPerPixel"), pixelsPerPixel);
    gl.uniform1f(starProgram.uniforms("screenPixel"), window.devicePixelRatio);
    gl.uniform1f(starProgram.uniforms("largestPoint"), largestPoint);
    gl.bindVertexArray(starShape);
    // Stars are drawn only over the photograph, since the dark past its edges
    // is sky that wasn't photographed. The chosen star is drawn wherever it
    // is, so its ring never circles nothing.
    gl.enable(gl.SCISSOR_TEST);
    scissorTo(edges, stage);
    if (chosen >= 0 && chosen < starCount) {
      gl.drawArrays(gl.POINTS, 0, chosen);
      gl.drawArrays(gl.POINTS, chosen + 1, starCount - chosen - 1);
      gl.disable(gl.SCISSOR_TEST);
      gl.drawArrays(gl.POINTS, chosen, 1);
    } else {
      gl.drawArrays(gl.POINTS, 0, starCount);
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  function scissorTo(edges: Edges, stage: StageOnCanvas) {
    const canvas = gl.canvas as HTMLCanvasElement;
    const ratio = canvas.width / canvas.clientWidth;
    const across = (at: number) =>
      (at + stage.left + stage.clientWidth / 2) * ratio;
    const down = (at: number) =>
      (at + stage.top + stage.clientHeight / 2) * ratio;
    const left = Math.max(0, Math.floor(across(edges.left)));
    const right = Math.min(canvas.width, Math.ceil(across(edges.right)));
    const top = Math.max(0, Math.floor(down(edges.top)));
    const bottom = Math.min(canvas.height, Math.ceil(down(edges.bottom)));
    // WebGL counts rows up from the bottom of the canvas.
    gl.scissor(
      left,
      canvas.height - bottom,
      Math.max(0, right - left),
      Math.max(0, bottom - top),
    );
  }

  return {
    draw,
    /** Frees the view's memory on the GPU. */
    close() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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
 * the view, per unit of distance, shifted rather than turned so that
 * `center` stays in the middle and the photograph stays a flat rectangle
 * facing the reader. Nothing nearer than a tenth of a light-year is shown.
 */
function perspective(
  tanHalf: number,
  aspect: number,
  eye: number[],
  center: number[],
) {
  const near = 0.1;
  // Far enough for every star and for the photograph, however far it is:
  // `center` is on it.
  const far = Math.max(FARTHEST_SAVED, 2 * center[2]);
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
