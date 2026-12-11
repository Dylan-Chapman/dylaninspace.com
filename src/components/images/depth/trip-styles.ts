/** The trip's colors and fonts, read from the page's styles, as a canvas takes them. */
import { colorVariable, type ChartColor } from "@/utils/sky/chart-style";

export type TripStyles = ReturnType<typeof tripStyles>;

/**
 * The colors and fonts on `element`. The chart's surface color is the
 * trip's own sky, so outlines cut stars and names out of it.
 */
export function tripStyles(element: HTMLElement) {
  const probe = document.createElement("span");
  probe.hidden = true;
  element.append(probe);
  const color = (value: string) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  // A canvas can't take every color a browser computes, such as a
  // color-mix, so the hills darken the night color here instead.
  const darkened = (value: string, by: number) => {
    const [r, g, b] = (color(value).match(/[\d.]+/g) ?? []).map(Number);
    return `rgb(${r * by} ${g * by} ${b * by})`;
  };
  const sky = color("var(--color-night-950)");
  const styles = {
    sky,
    glow: color("var(--color-night-800)"),
    hills: [
      color("var(--color-night-900)"),
      darkened("var(--color-night-950)", 0.6),
      darkened("var(--color-night-950)", 0.3),
    ],
    chart: {
      ink: color(colorVariable.ink),
      muted: color(colorVariable.muted),
      rule: color(colorVariable.rule),
      accent: color(colorVariable.accent),
      surface: sky,
    } satisfies Record<ChartColor, string>,
    serif: getComputedStyle(probe).getPropertyValue("--font-serif"),
    mono: getComputedStyle(probe).getPropertyValue("--font-mono"),
  };
  probe.remove();
  return styles;
}
