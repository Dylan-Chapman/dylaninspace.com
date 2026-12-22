/** Helpers for drawing with WebGL2: shaders made ready to use, and colors as WebGL takes them. */

/**
 * A CSS color's red, green and blue from 0 to 1, as WebGL takes them. A
 * canvas works them out from any color the page can use, such as oklch.
 */
export function rgbOf(color: string) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/** Compiles two shaders into a program, and returns it with a way to find its uniforms. */
export function program(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) {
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
