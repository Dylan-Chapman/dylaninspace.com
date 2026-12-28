/** Stands moments' names in the sky over their sounds, stacked so none covers another. */
import { stackedNames } from "./stacked-names";

// In pixels, to leave some of each line showing under its name.
const ABOVE_PEAKS = 32;

/** Where names can stand, in pixels. */
interface Sky {
  width: number;
  /** The highest a name can go. */
  top: number;
  /** Where the highest peak ends. */
  peaksEnd: number;
}

/** A moment's name on the page, and where it was last placed. */
export interface StandingName {
  element: HTMLElement;
  text: HTMLElement;
  /** Once it shows, how far it is above the lowest place for one, and how far its middle is to the right of its line. */
  place?: { lift: number; aside: number };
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
    name.measured = { widest, lines: Math.ceil(share * widest) };
  }
  return name.measured.lines;
}

export const namesIn = (view: HTMLElement): StandingName[] =>
  [...view.querySelectorAll<HTMLElement>("[data-at]")].map((element) => ({
    element,
    text: element.querySelector<HTMLElement>("[data-name]")!,
  }));

/**
 * Stands each name over the tip of its sound, above where the peaks end, all
 * in pixels. A name goes only a share of the way toward a new place in the
 * stack. Says whether any has farther to go.
 */
export function standNames(
  names: { name: StandingName; tip: { x: number; y: number } }[],
  { width, top: highest, peaksEnd }: Sky,
  share = 1,
) {
  const sizes = names.map(({ name, tip }) => ({
    x: tip.x,
    width: widthOf(name),
    height: name.text.offsetHeight,
  }));
  const places = stackedNames(sizes, width);
  const stackHeight = Math.max(
    0,
    ...sizes.map(({ height }, i) => places[i].lift + height),
  );
  // Where the landscape leaves too little sky, the names go over it.
  const lowest = Math.max(highest + stackHeight, peaksEnd - ABOVE_PEAKS);

  let moving = false;
  names.forEach(({ name, tip }, i) => {
    const { height } = sizes[i];
    const wanted = {
      lift: places[i].lift,
      aside: places[i].left + sizes[i].width / 2 - tip.x,
    };
    const from = name.place ?? wanted;
    name.place = {
      lift: toward(from.lift, wanted.lift, share),
      aside: toward(from.aside, wanted.aside, share),
    };
    moving ||=
      name.place.lift !== wanted.lift || name.place.aside !== wanted.aside;
    const top = lowest - name.place.lift - height;
    const { style } = name.element;
    style.left = `${tip.x}px`;
    style.top = `${top}px`;
    style.height = `${Math.max(height, tip.y - top)}px`;
    style.setProperty("--aside", `${name.place.aside}px`);
    style.setProperty("--name-height", `${height}px`);
  });
  return moving;
}

/** Goes a share of the way, and the whole way once it's within half a pixel. */
function toward(from: number, to: number, share: number) {
  return Math.abs(to - from) < 0.5 ? to : from + (to - from) * share;
}
