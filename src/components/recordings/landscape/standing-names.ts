/** Stands moments' names in the sky over their sounds, stacked so none covers another. */
import { stackedNames } from "./stacked-names";

// In pixels.
const EDGE_ROOM = 8;
const ABOVE_PEAKS = 14;

/** A moment's name on the page, and where it was last placed. */
export interface StandingName {
  element: HTMLElement;
  text: HTMLElement;
  /** How far the name is above the lowest place for one, once it shows. */
  lift?: number;
  leftward: boolean;
  /** The widest its lines can be, and how wide they are when broken evenly. */
  measured?: { widest: number; lines: number };
}

/** How wide a name's lines are. The browser leaves its box wider when it breaks them evenly. */
function widthOf(name: StandingName) {
  const widest = name.text.offsetWidth;
  if (name.measured?.widest !== widest) {
    const lines = document.createRange();
    lines.selectNodeContents(name.text);
    const box = name.text.getBoundingClientRect();
    const share = lines.getBoundingClientRect().width / box.width;
    const { paddingLeft, paddingRight } = getComputedStyle(name.text);
    const padding = parseFloat(paddingLeft) + parseFloat(paddingRight);
    name.measured = { widest, lines: Math.ceil(share * widest + padding) };
  }
  return name.measured.lines;
}

export const namesIn = (view: HTMLElement): StandingName[] =>
  [...view.querySelectorAll<HTMLElement>("[data-at]")].map((element) => ({
    element,
    text: element.querySelector<HTMLElement>("[data-name]")!,
    leftward: false,
  }));

/**
 * Stands each name over the tip of its sound, above where the peaks end, all
 * in pixels. A name goes only a share of the way toward a new place in the
 * stack. Says whether any has farther to go.
 */
export function standNames(
  names: { name: StandingName; tip: { x: number; y: number } }[],
  { width, peaksEnd, share }: Record<"width" | "peaksEnd" | "share", number>,
) {
  const flags = names.map(({ name, tip }) => {
    const nameWidth = widthOf(name);
    const roomOnLeft = tip.x - nameWidth > EDGE_ROOM;
    const roomOnRight = tip.x + nameWidth + EDGE_ROOM < width;
    // Once a name shows, it changes sides only if it has to, so it doesn't
    // hop across its line as the sound drifts.
    const keepsLeft = name.lift !== undefined && name.leftward && roomOnLeft;
    name.leftward = keepsLeft || !roomOnRight;
    return {
      x: tip.x,
      width: nameWidth,
      height: name.text.offsetHeight,
      leftward: name.leftward,
    };
  });

  const lifts = stackedNames(flags);
  const stackHeight = Math.max(0, ...flags.map((f, i) => lifts[i] + f.height));
  // Where the landscape reaches the top of the view, the names go over it.
  const lowest = Math.max(stackHeight + EDGE_ROOM, peaksEnd - ABOVE_PEAKS);

  let moving = false;
  names.forEach(({ name, tip }, i) => {
    const { height, leftward } = flags[i];
    const from = name.lift ?? lifts[i];
    const left = lifts[i] - from;
    name.lift = Math.abs(left) < 0.5 ? lifts[i] : from + left * share;
    moving ||= name.lift !== lifts[i];
    const top = lowest - name.lift - height;
    name.element.toggleAttribute("data-leftward", leftward);
    name.element.style.left = `${tip.x}px`;
    name.element.style.top = `${top}px`;
    name.element.style.height = `${Math.max(height, tip.y - top)}px`;
  });
  return moving;
}
