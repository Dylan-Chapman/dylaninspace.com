/** Draws the side view's stars with WebGL2 once the reader turns it, as the drawing made when the site was built shows them. */
import { coreAndHalo, lightOf, tint } from "../depth/star-light";
import { AREA } from "./side-drawing";
import { readSideStars } from "./side-stars-file";

// Light fainter than this would round to black.
const FAINTEST = 1 / 255;

// Each star is a square reaching as far as its light, with its core and halo
// worked out at 4 by 4 points in each pixel and averaged, as the drawing made
// when the site is built works them out at four times its size and is then
// shrunk. Worked out once per pixel, a star smaller than a pixel would be
// held to the smallest size a star is drawn and spread into a blob. Light
// builds up toward white and stops there, and stars that overlap add their
// light, as in the 3D view's star shader.
const SAMPLES = 4;
const VERTEX = `#version 300 es
in vec2 corner;
in vec2 position;
in vec4 spots;
in vec3 tint;
in float reach;
uniform vec2 canvasSize;
out vec2 offset;
out vec4 starSpots;
out vec3 starTint;
void main() {
  offset = corner * reach;
  vec2 at = (position + offset) / canvasSize * 2.0 - 1.0;
  gl_Position = vec4(at.x, -at.y, 0.0, 1.0);
  starSpots = spots;
  starTint = tint;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 offset;
in vec4 starSpots;
in vec3 starTint;
out vec4 color;
const float SAMPLES = ${SAMPLES}.0;
void main() {
  float shown = 0.0;
  for (float i = 0.0; i < SAMPLES; i++) {
    for (float j = 0.0; j < SAMPLES; j++) {
      vec2 at = offset + (vec2(i, j) + 0.5) / SAMPLES - 0.5;
      float r2 = dot(at, at);
      float profile =
        starSpots.x * exp(-r2 / (2.0 * starSpots.y * starSpots.y)) +
        starSpots.z * exp(-r2 / (2.0 * starSpots.w * starSpots.w));
      shown += 1.0 - exp(-profile);
    }
  }
  color = vec4(starTint * shown / (SAMPLES * SAMPLES), 1.0);
}`;
// Each star's light and size: its core's light and size, its halo's, its
// tint, and how far its light reaches, in pixels of the canvas.
const PER_STAR = 8;

function program(gl: WebGL2RenderingContext) {
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(made) ?? "The stars can't be drawn.");
  return made;
}

/**
 * Fetches the stars from `address` and returns a function that draws them
 * on `canvas`, each where `point` places it, in the drawing's units, with
 * `pixelsPerUnit` of the canvas to each and the drawing's corner `corner`
 * pixels from the canvas's. The photograph is `width` pixels wide. It fails
 * without WebGL2 or the stars.
 */
export async function sideStars(
  canvas: HTMLCanvasElement,
  address: string,
  width: number,
) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw new Error("This browser can’t draw the stars.");
  const response = await fetch(address);
  if (!response.ok) throw new Error(`The stars didn't load from ${address}.`);
  const { photographed, stars } = readSideStars(await response.arrayBuffer());

  const drawer = program(gl);
  gl.useProgram(drawer);
  const vertices = gl.createVertexArray();
  gl.bindVertexArray(vertices);
  const attribute = (
    name: string,
    size: number,
    stride: number,
    offset: number,
    perStar: boolean,
  ) => {
    const at = gl.getAttribLocation(drawer, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(at, perStar ? 1 : 0);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  attribute("corner", 2, 2, 0, false);
  const lights = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lights);
  attribute("spots", 4, PER_STAR, 0, true);
  attribute("tint", 3, PER_STAR, 4, true);
  attribute("reach", 1, PER_STAR, 7, true);
  const positions = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positions);
  attribute("position", 2, 2, 0, true);
  const canvasSize = gl.getUniformLocation(drawer, "canvasSize");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);

  // Each star looks as it does in the photograph shown as wide as the
  // drawing, so its light changes only with the drawing's size.
  let lightsFor = 0;
  function measureLights(pixelsPerUnit: number) {
    const pixelsPerPixel = (pixelsPerUnit * AREA.width) / width;
    if (pixelsPerPixel === lightsFor) return;
    lightsFor = pixelsPerPixel;
    const data = new Float32Array(stars.length * PER_STAR);
    stars.forEach(({ magnitude, color }, i) => {
      const [brightness, spread] = lightOf(photographed, magnitude);
      const spots = coreAndHalo(
        brightness,
        spread,
        pixelsPerPixel * SAMPLES,
      ).map(({ light, size }) => ({ light, size: size / SAMPLES }));
      // Half a pixel more, so the square covers every pixel the star's
      // light touches at any of its points.
      const reach =
        0.5 +
        Math.max(
          ...spots.map(
            ({ light, size }) =>
              size * Math.sqrt(2 * Math.log(Math.max(light / FAINTEST, 1))),
          ),
        );
      const [core, halo] = spots;
      data.set(
        [core.light, core.size, halo.light, halo.size, ...tint(color), reach],
        i * PER_STAR,
      );
    });
    gl!.bindBuffer(gl!.ARRAY_BUFFER, lights);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
  }

  const placed = new Float32Array(stars.length * 2);
  return (
    point: (x: number, y: number, at: number) => [number, number],
    pixelsPerUnit: number,
    corner: [number, number],
  ) => {
    measureLights(pixelsPerUnit);
    stars.forEach(({ x, y, at }, i) => {
      const [px, py] = point(x, y, at);
      placed[i * 2] = corner[0] + px * pixelsPerUnit;
      placed[i * 2 + 1] = corner[1] + py * pixelsPerUnit;
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, placed, gl.DYNAMIC_DRAW);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(canvasSize, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, stars.length);
  };
}
