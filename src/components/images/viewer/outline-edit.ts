/**
 * Moving, resizing and turning an object's outline in the dev server's
 * outline editor, and writing it as the entry's front matter.
 */
import type { outlineOnPhotograph } from "@/utils/other-objects";

/** An outline in the photograph file's pixels, half its width and height across, turned clockwise in degrees. */
export type Ellipse = ReturnType<typeof outlineOnPhotograph>;
type Point = { x: number; y: number };

/** What the outline editor starts from. */
export interface OutlinesToEdit {
  /** How many of the file's pixels each pixel of the front matter spans. */
  scale: number;
  objects: {
    name: string;
    /** The front matter's line that the object's outline goes under, such as `- simbad: IC 410`. */
    under: string;
    outline: Ellipse;
    /** Where the outline came from, before any editing. */
    from: "entry" | "catalog" | "nowhere";
  }[];
}

// No outline is drawn smaller than this, in the file's pixels, so its
// handles never land on top of each other.
const SMALLEST = 2;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** A point `along` the outline's width and `down` its height from its middle, turned with it. */
function turnedPoint({ x, y, rotation }: Ellipse, along: number, down: number) {
  const turn = radians(rotation);
  return {
    x: x + along * Math.cos(turn) - down * Math.sin(turn),
    y: y + along * Math.sin(turn) + down * Math.cos(turn),
  };
}

/**
 * Where the outline's handles go: at the end of its width, at the end of its
 * height, and `reach` pixels past its top, for turning it.
 */
export const handlesOf = (ellipse: Ellipse, reach: number) => ({
  width: turnedPoint(ellipse, ellipse.rx, 0),
  height: turnedPoint(ellipse, 0, ellipse.ry),
  top: turnedPoint(ellipse, 0, -ellipse.ry),
  turn: turnedPoint(ellipse, 0, -ellipse.ry - reach),
});

export const movedBy = (ellipse: Ellipse, dx: number, dy: number) => ({
  ...ellipse,
  x: ellipse.x + dx,
  y: ellipse.y + dy,
});

/** The outline with its width or height reaching `point`, measured along it. */
export function resizedTo(
  ellipse: Ellipse,
  side: "width" | "height",
  point: Point,
): Ellipse {
  const turn = radians(ellipse.rotation);
  const dx = point.x - ellipse.x;
  const dy = point.y - ellipse.y;
  const reach =
    side === "width"
      ? dx * Math.cos(turn) + dy * Math.sin(turn)
      : -dx * Math.sin(turn) + dy * Math.cos(turn);
  const half = Math.max(SMALLEST, Math.abs(reach));
  return side === "width" ? { ...ellipse, rx: half } : { ...ellipse, ry: half };
}

/** The outline turned so its top points at `point`. */
export const turnedTo = (ellipse: Ellipse, point: Point): Ellipse => ({
  ...ellipse,
  rotation:
    (Math.atan2(point.x - ellipse.x, ellipse.y - point.y) * 180) / Math.PI,
});

/**
 * The outline as the entry's front matter gives it, in the pixels the plate
 * solve was measured in, `scale` times fewer than the file's. An outline
 * turned half a turn is the same outline, so the angle stays within a
 * quarter turn either way, and a straight one leaves it out.
 */
export function frontMatterOf(ellipse: Ellipse, scale: number) {
  const pixels = (value: number) => Math.round(value / scale);
  const turned = Math.round(ellipse.rotation) % 180;
  const angle =
    turned > 90 ? turned - 180 : turned <= -90 ? turned + 180 : turned;
  const parts = [
    `x: ${pixels(ellipse.x)}`,
    `y: ${pixels(ellipse.y)}`,
    `width: ${pixels(2 * ellipse.rx)}`,
    `height: ${pixels(2 * ellipse.ry)}`,
    ...(angle === 0 ? [] : [`angle: ${angle}`]),
  ];
  return `outline: { ${parts.join(", ")} }`;
}
