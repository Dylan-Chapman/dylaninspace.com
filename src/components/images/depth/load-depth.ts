/** Loads what the 3D view draws, which stays on the stage while the photograph is set at one distance or another. */
import { fileFor } from "@/utils/photo-files";
import { starsFrom } from "../shared/stars-from";
import { quasarVertices, starVertices } from "../shared/star-light";
import type { Scene } from "./depth-view";
import { placeOnSky } from "./projection";
import { createRenderer, loadTexture, webgl2On } from "./renderer";
import type { SkyData } from "./trip-moment";

export type LoadedDepth = Awaited<ReturnType<typeof loadDepth>>;

/**
 * Loads the photographs, stars and sky of `whole`, the scene of the whole
 * photograph, and adds canvases for them to the stage. Aborting `cancel` stops
 * anything being added.
 */
export async function loadDepth(
  whole: Scene,
  stage: HTMLElement,
  cancel: AbortSignal,
) {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute";
  const gl = webgl2On(canvas);
  const release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();

  // The photograph with its stars shows only near Earth, no larger than the
  // screen; the reader comes much closer to the starless one, so it's as
  // large as the GPU can hold.
  const largestTexture: number = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const photographSize = Math.min(
    largestTexture,
    Math.max(screen.width, screen.height) * window.devicePixelRatio,
  );
  const [photograph, starless, stars, sky] = await Promise.all([
    loadTexture(
      gl,
      fileFor(whole.photograph, photographSize).src,
      photographSize,
    ),
    loadTexture(gl, fileFor(whole.starless, largestTexture).src),
    starsFrom(whole.stars),
    // Without its sky, the 3D view still opens, at Earth.
    whole.sky
      ? fetch(whole.sky)
          .then(
            (response) =>
              (response.ok ? response.json() : undefined) as Promise<
                SkyData | undefined
              >,
          )
          .catch(() => undefined)
      : undefined,
  ]);
  // A view that opened after the reader left would take over the panel the
  // photograph shares with it.
  if (cancel.aborted) {
    release();
    cancel.throwIfAborted();
  }
  const vertices = starVertices(stars, placeOnSky(whole.plateSolve));
  const renderer = createRenderer(gl, {
    photograph,
    starless,
    width: whole.width,
    height: whole.height,
    stars: vertices,
    quasars: quasarVertices(
      (whole.others ?? []).flatMap(({ outline: { x, y }, quasar }) =>
        quasar ? [{ x, y, ...quasar }] : [],
      ),
      stars.photographed,
    ),
    // The same as the plain viewer's, so switching views doesn't change it.
    background: getComputedStyle(stage.closest("dialog")!).backgroundColor,
  });
  const tripCanvas = document.createElement("canvas");
  tripCanvas.className = "pointer-events-none absolute";
  stage.prepend(canvas, tripCanvas);

  return {
    canvas,
    tripCanvas,
    renderer,
    stars,
    vertices,
    starDistances: stars.distance.toSorted(),
    sky,
    /** Removes the canvases and frees their memory on the GPU. */
    close() {
      release();
      canvas.remove();
      tripCanvas.remove();
    },
  };
}
