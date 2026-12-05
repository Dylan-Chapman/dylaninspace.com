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
 * How many lines a glyph draws, from 0 for a small glyph in a list to 1 for a
 * large one standing alone. A small glyph with every line would look like a
 * dark smudge, so it draws fewer.
 */
export type Detail = number;

export interface Drawing {
  body: string;
  silhouette: string;
}

export const TAU = Math.PI * 2;

export const pick = <T>(rng: Rng, list: T[]) =>
  list[Math.floor(rng.next() * list.length)];

const clamp = (detail: Detail) => Math.min(1, Math.max(0, detail));

/** A value between what a small glyph uses (at 0) and a large one (at 1). */
export const mix = (detail: Detail, small: number, large: number) =>
  small + (large - small) * clamp(detail);

/** A whole number between what a small glyph uses and a large one, such as a count of lines. */
export const scaled = (detail: Detail, small: number, large: number) =>
  Math.round(mix(detail, small, large));
