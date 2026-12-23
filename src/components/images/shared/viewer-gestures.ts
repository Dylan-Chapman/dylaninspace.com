/** The gestures each of the viewer's views answers to, which both the hint on its stage and the Controls card list. */

/** The event the trip's stage sends when the reader taps or clicks a name, which is one of the trip hint's actions. */
export const TRIP_NAME_TAPPED = "trip-name-tapped";

/** A gesture in one of the viewer's views. */
export interface Gesture {
  /** The gesture with a mouse or trackpad, as the card names it: "Scroll". */
  mouse: string;
  /** What it does, as the card says it: "Zoom in and out". */
  does: string;
  /** In the 3D view, whether it works only on the trip in from the ground or only past it. */
  only?: "on-trip" | "past-trip";
  /** How the stage's hint offers it, if it does. */
  hint?: {
    /**
     * What the viewer remembers the reader has done: zoom, move, travel, name
     * or star. Moving counts in both views, as it shares the name.
     */
    name: string;
    /** What it does, in the few words that follow "to" in the hint: "Scroll to zoom". */
    to?: string;
    /** The gesture on a touch screen, where it differs from the mouse's. */
    touch?: string;
    /** Offers it only once the view is zoomed in far enough for it to do something, as dragging needs. */
    whileZoomed?: boolean;
  };
}

/** One action in a stage's hint, worded for a mouse and for a touch screen. */
export interface HintActionWords {
  name: string;
  mouse: string;
  touch: string;
  whileZoomed: boolean;
}

/** What the reader can choose in the 3D view, for the card and the hints: "star or object". */
export const choosable = (objects: boolean) =>
  objects ? "star or object" : "star";

/**
 * The gestures of the photograph, of the 3D view and of the side view, in
 * the order the card lists them. `objects` says whether the photograph has
 * other objects the reader can choose.
 */
export function viewerGestures(objects: boolean) {
  const photograph: Gesture[] = [
    {
      mouse: "Scroll",
      does: "Zoom in and out",
      hint: { name: "zoom", to: "zoom", touch: "Pinch or double-tap" },
    },
    {
      mouse: "Drag",
      does: "Move the photograph",
      hint: { name: "move", to: "move", whileZoomed: true },
    },
    { mouse: "Double-click", does: "Zoom in, or back out" },
    ...(objects ? [{ mouse: "Click an object", does: "Show what it is" }] : []),
  ];
  const depth: Gesture[] = [
    {
      mouse: "Scroll",
      does: "Travel in and out",
      hint: { name: "travel", to: "travel", touch: "Pinch" },
    },
    {
      mouse: "Drag",
      does: "Move the view",
      only: "past-trip",
      hint: { name: "move", to: "move", whileZoomed: true },
    },
    {
      mouse: `Click a ${choosable(objects)}`,
      does: "Show what it is",
      only: "past-trip",
      hint: { name: "star", touch: `Tap a ${choosable(objects)}` },
    },
    {
      mouse: "Click a name",
      does: "Highlight it",
      only: "on-trip",
      hint: { name: "name", touch: "Tap a name" },
    },
  ];
  const side: Gesture[] = [
    {
      mouse: "Drag",
      does: "Turn the drawing",
      hint: { name: "turn", to: "turn" },
    },
  ];
  return { photograph, depth, side };
}

/**
 * The actions a stage's hint lists: the gestures that have a hint and work
 * `where` the hint shows, on the trip or past it, or anywhere without it.
 */
export function hintActions(
  gestures: Gesture[],
  where?: "on-trip" | "past-trip",
): HintActionWords[] {
  return gestures.flatMap(({ mouse, only, hint }) => {
    if (!hint || (only && only !== where)) return [];
    const words = (gesture: string) =>
      hint.to ? `${gesture} to ${hint.to}` : gesture;
    return [
      {
        name: hint.name,
        mouse: words(mouse),
        touch: words(hint.touch ?? mouse),
        whileZoomed: hint.whileZoomed ?? false,
      },
    ];
  });
}
