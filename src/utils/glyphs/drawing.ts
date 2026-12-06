/**
 * What every glyph form shares: the random numbers it draws from, how much
 * detail to draw, and what it returns.
 *
 * Every form draws into a 200-unit box centered on (100, 100) and returns:
 * - body: SVG elements drawn in currentColor
 * - silhouette: black shapes that cover the drawing, used to hide the back of
 *   the orbit where it passes behind
 */
import type { random } from "@/utils/random";

export type Rng = ReturnType<typeof random>;

/**
 * How many lines a glyph draws: 0 for a small glyph in a list, 1 for a large
 * one standing alone. A small glyph with every line would look like a dark
 * smudge, so it draws fewer. Values below 0 draw fewer still, for a favicon,
 * and values above 1 draw more.
 */
export type Detail = number;

export interface Drawing {
  body: string;
  silhouette: string;
}

export const TAU = Math.PI * 2;

export const pick = <T>(rng: Rng, list: T[]) =>
  list[Math.floor(rng.next() * list.length)];

/**
 * A value between what a small glyph uses (at 0) and a large one (at 1). Both
 * must be above 0. Past either end, the value keeps changing by the same
 * ratio for each step of 1, so it never reaches 0 or turns negative: with 10
 * lines at 0 and 20 at 1, detail -1 draws 5 and detail 2 draws 40.
 */
export const mix = (detail: Detail, small: number, large: number) => {
  if (detail < 0) return small * (large / small) ** detail;
  if (detail > 1) return large * (large / small) ** (detail - 1);
  return small + (large - small) * detail;
};

/**
 * A whole number between what a small glyph uses and a large one, such as a
 * count of lines. It is always at least 1, however low the detail.
 */
export const scaled = (detail: Detail, small: number, large: number) =>
  Math.max(1, Math.round(mix(detail, small, large)));
