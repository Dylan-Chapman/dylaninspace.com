/** How far a pointer can move and still click, and how near it must come to choose something, the same in both of the viewer's views. */

// A pointer that moves this many pixels or more between pressing and letting
// go is dragging, not clicking or tapping.
export const DRAG_PX = 6;

// How far outside a star's noticeable light or an object's ring, in pixels, a
// click or a finger can be and still choose it. A fingertip covers much more
// than a mouse pointer, so it reaches further.
const CLICK_REACH = 4;
const TOUCH_REACH = 22;

/** How far a pointer of a type, such as "mouse" or "touch", reaches to choose something, in pixels. */
export const reachOf = (pointerType: string) =>
  pointerType === "mouse" ? CLICK_REACH : TOUCH_REACH;
