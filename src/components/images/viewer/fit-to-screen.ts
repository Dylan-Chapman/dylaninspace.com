/** Makes the viewer look the same on a zoomed-in page as on one that isn't. */

export type Screen = Pick<
  VisualViewport,
  "scale" | "offsetTop" | "offsetLeft" | "width" | "height"
>;

// The browser's zoom enlarges the part of the page on screen to fill the
// screen. Laying the viewer out at the size of the whole screen, then
// shrinking it to that part, lets the zoom enlarge it back to exactly the
// screen, so its text and buttons keep their usual size.
export function layoutOn(screen: Screen | null) {
  const zoom = screen?.scale ?? 1;
  if (!screen || zoom <= 1) {
    return {
      inset: "",
      width: "",
      height: "",
      transform: "",
      transformOrigin: "",
    };
  }
  return {
    inset: `${screen.offsetTop}px auto auto ${screen.offsetLeft}px`,
    width: `${screen.width * zoom}px`,
    height: `${screen.height * zoom}px`,
    transform: `scale(${1 / zoom})`,
    transformOrigin: "top left",
  };
}

// The page's zoom can't change while the viewer is open, but the screen can
// still turn.
export function fitToScreen(dialog: HTMLDialogElement, whileOpen: AbortSignal) {
  const fit = () => Object.assign(dialog.style, layoutOn(visualViewport));
  fit();
  for (const change of ["resize", "scroll"])
    visualViewport?.addEventListener(change, fit, { signal: whileOpen });
}
