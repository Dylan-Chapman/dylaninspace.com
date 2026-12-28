/** Works out how far a turn of the wheel scrolls, in pixels. */

// For browsers that scroll by lines.
const PIXELS_PER_LINE = 16;

/** How many pixels down `event` scrolls, where scrolling by a page scrolls `page` pixels. */
export const wheelPixels = (
  event: Pick<WheelEvent, "deltaY" | "deltaMode">,
  page: number,
) => [1, PIXELS_PER_LINE, page][event.deltaMode] * event.deltaY;
