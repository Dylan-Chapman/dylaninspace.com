/** Draws how far away the landscape is into a texture, for finding the edges of its ridges. */

/** Returns how to fill the texture, which stays bound to one of WebGL's texture units. */
export function depthTexture(gl: WebGL2RenderingContext, unit: number) {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  let filledSize = "";
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  return function fill(width: number, height: number, draw: () => void) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (filledSize !== `${width} ${height}`) {
      filledSize = `${width} ${height}`;
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.DEPTH_COMPONENT24,
        width,
        height,
        0,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        null,
      );
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.drawBuffers([gl.NONE]);
    // A texture can't be read while it's drawn to.
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
}
