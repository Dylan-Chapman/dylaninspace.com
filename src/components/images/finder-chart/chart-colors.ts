/** The Tailwind classes for each chart color, written out so Tailwind finds them. */
import type { ChartColor } from "@/utils/sky/chart-style";

export const strokeClass: Record<ChartColor, string> = {
  ink: "stroke-ink",
  muted: "stroke-ink-muted",
  rule: "stroke-rule",
  accent: "stroke-accent",
  surface: "stroke-surface",
};

export const fillClass: Record<ChartColor, string> = {
  ink: "fill-ink",
  muted: "fill-ink-muted",
  rule: "fill-rule",
  accent: "fill-accent",
  surface: "fill-surface",
};
