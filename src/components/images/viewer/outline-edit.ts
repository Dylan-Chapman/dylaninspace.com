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

/** Whether `point` is inside the outline or on its edge. */
export function isInside(ellipse: Ellipse, point: Point) {
  const turn = radians(ellipse.rotation);
  const dx = point.x - ellipse.x;
  const dy = point.y - ellipse.y;
  const along = dx * Math.cos(turn) + dy * Math.sin(turn);
  const down = -dx * Math.sin(turn) + dy * Math.cos(turn);
  return (along / ellipse.rx) ** 2 + (down / ellipse.ry) ** 2 <= 1;
}

export const movedBy = (ellipse: Ellipse, dx: number, dy: number) => ({
  ...ellipse,
  x: ellipse.x + dx,
  y: ellipse.y + dy,
});

/**
 * The outline with the end of its width or height pulled to `point`,
 * measured along it. The opposite end stays where it is, so the middle
 * moves half as far as the pulled end.
 */
export function resizedTo(
  ellipse: Ellipse,
  side: "width" | "height",
  point: Point,
): Ellipse {
  const turn = radians(ellipse.rotation);
  const along =
    side === "width"
      ? { x: Math.cos(turn), y: Math.sin(turn) }
      : { x: -Math.sin(turn), y: Math.cos(turn) };
  const half = side === "width" ? ellipse.rx : ellipse.ry;
  const fixed = {
    x: ellipse.x - half * along.x,
    y: ellipse.y - half * along.y,
  };
  const reach = (point.x - fixed.x) * along.x + (point.y - fixed.y) * along.y;
  const resized = Math.max(SMALLEST, reach / 2);
  return {
    ...ellipse,
    x: fixed.x + resized * along.x,
    y: fixed.y + resized * along.y,
    ...(side === "width" ? { rx: resized } : { ry: resized }),
  };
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
