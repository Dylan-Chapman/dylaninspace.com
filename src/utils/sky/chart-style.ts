/**
 * How finder charts draw their lines, stars and names, shared by the charts
 * on paper and the trip in from the ground so the two look the same. Widths
 * are in a panel's units. It imports nothing, so the 3D view's script can use
 * it without the charts' star data.
 */

/** One of the colors of the surface a chart is drawn on. */
export type ChartColor = "ink" | "muted" | "rule" | "accent" | "surface";

/** The CSS variable that holds each color. */
export const colorVariable: Record<ChartColor, string> = {
  ink: "var(--ink)",
  muted: "var(--ink-muted)",
  rule: "var(--rule)",
  accent: "var(--accent)",
  surface: "var(--surface)",
};

/** Each group of constellation lines, from faintest to strongest. */
export const LINES = {
  /** Every other constellation's lines. */
  others: { width: 0.3, color: "rule" },
  /** The other patterns people know. */
  patterns: { width: 0.4, color: "muted" },
  /** The photograph's constellation, with the landmark's pattern on the first panel. */
  figure: { width: 0.45, color: "ink" },
} as const satisfies Record<string, { width: number; color: ChartColor }>;

/**
 * Stars are dots, and stars and names both sit on an outline in the
 * surface's color that breaks the lines behind them, as on a printed atlas.
 */
export const STARS = { color: "ink", outline: 0.6 } as const;
export const NAME_OUTLINE = 1;

/**
 * The photograph's frame on the first panel and on the trip, on an outline
 * in the surface's color like a star's. The panel fills it faintly; the trip
 * shows the photograph inside it.
 */
export const FRAME = {
  width: 0.45,
  color: "accent",
  outline: 0.6,
  fill: 0.35,
} as const;

/**
 * The weight of a bold name. The photograph's name is bold, since it's
 * smaller than a pattern's name and is the one the reader is looking for.
 */
export const BOLD_NAME_WEIGHT = 600;

/** The compass points along the first panel's horizon. */
export const COMPASS_COLOR: ChartColor = "ink";

/**
 * A pattern's name is in ink and a star's is muted, so the patterns read
 * first. The photograph's name is in its frame's color, so the two read as
 * one.
 */
export const nameColor = (
  kind: "star" | "pattern" | "photograph",
): ChartColor =>
  kind === "photograph" ? FRAME.color : kind === "star" ? "muted" : "ink";

/** How a name, with its star or lines, looks while the reader points at it. */
export const HIGHLIGHT = {
  color: "ink",
  weight: 600,
  lineWidth: 0.8,
  starScale: 1.35,
} as const;

/**
 * How far past a star the pointer still finds it, and how wide the band
 * along a line is that finds the line: about 10 pixels at the size the charts
 * are drawn on a phone.
 */
export const POINTER_REACH = 3;
