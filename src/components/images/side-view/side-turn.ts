/** Lets the reader turn the side view by dragging it or with the arrow keys, drawing it again from each turn. */
import {
  AREA,
  areaWithin,
  USUAL_TYPE,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { sideDrawing } from "./side-drawing";
import { steadyPlaces } from "./side-names";
import { nameFades } from "./name-fades";
import { sideStars } from "./side-stars";
import { TURNS } from "./turned-view";

// How many degrees the drawing turns for each pixel the pointer moves, and
// for each press of an arrow key. Judged by eye, so a drag across most of
// the drawing turns it from straight on to edge-on.
const DEGREES_PER_PIXEL = 0.12;
const DEGREES_PER_KEY = 5;
// A notch of a mouse wheel scrolls about this far, so it turns the drawing
// as far as an arrow key does.
const PIXELS_PER_NOTCH = 100;
const PIXELS_PER_LINE = 16;
// The sizes the names and the axis's numbers are kept between, in pixels of
// the screen, so they stay readable when the drawing fits a phone's width and
// don't crowd it when it fills a wide screen. The largest are judged by eye.
const NAMES = { smallest: 12, largest: 17.5 };
const MARKS = { smallest: 10, largest: 13.5 };
const between = (
  usual: number,
  { smallest, largest }: typeof NAMES,
  scale: number,
) => Math.min(Math.max(usual, smallest / scale), largest / scale);

const load = (image: Element) =>
  image.setAttribute("href", (image as SVGElement).dataset.href!);

const turnWithin = (turn: number) =>
  Math.min(Math.max(turn, TURNS.least), TURNS.most);

/**
 * Sets up turning in the side view on `stage`, once it's first shown, and
 * calls `starsMissing` if the page can't draw the stars.
 */
export function sideTurn(
  stage: HTMLElement,
  signal: AbortSignal,
  starsMissing: () => void,
) {
  const holder = stage.querySelector<HTMLElement>("[data-side-drawing]")!;
  const part = <T extends Element>(name: string) =>
    holder.querySelector<T>(`[data-side-${name}]`);
  const svg = holder.querySelector("svg")!;
  const edges = part("edges")!;
  const behind = part("behind")!;
  const front = part("front")!;
  const layers = [...holder.querySelectorAll("[data-side-layer]")];
  const canvas = part<HTMLCanvasElement>("stars")!;
  const backdrop = svg.querySelector("rect")!;
  const scroller = holder.parentElement!;
  const caption = scroller.querySelector<HTMLElement>(".caption");
  const data = JSON.parse(holder.dataset.sideDrawing!) as SideDrawingData & {
    turn: number;
  };
  let turn = data.turn;
  let drawStars: Awaited<ReturnType<typeof sideStars>> | undefined;
  let starsShown = true;
  let names: ReturnType<typeof sideDrawing>["names"] = [];
  const fadeNames = nameFades(front);
  const canDrawStars =
    "WebGL2RenderingContext" in window && Boolean(holder.dataset.stars);
  if (!canDrawStars) starsMissing();
  // The steady places depend on the type's size, so they're worked out again
  // only when it changes.
  let steady = { key: "", places: [] as ReturnType<typeof steadyPlaces> };

  // The drawing grows into the height the stage has left above the caption,
  // so a tall screen draws its layers larger.
  function fitArea(type: TypeSizes) {
    const style = getComputedStyle(scroller);
    const room =
      scroller.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      parseFloat(style.rowGap || "0") -
      (caption?.offsetHeight ?? 0);
    const area = areaWithin(data, (AREA.width * room) / svg.clientWidth, type);
    const changed =
      area.height !== data.area?.height ||
      area.padding.top !== data.area.padding.top ||
      area.padding.bottom !== data.area.padding.bottom;
    if (changed) {
      data.area = area;
      for (const each of [svg, front])
        each.setAttribute("viewBox", `0 0 ${area.width} ${area.height}`);
      backdrop.setAttribute("height", String(area.height));
    }
    // On a screen held upright the SVG's height follows its width, which a
    // scrollbar narrows, so it's set in pixels: otherwise a scrollbar would
    // make room for itself and stay. Beside the prints, it fills the stage.
    const upright = getComputedStyle(holder).flexGrow === "0";
    svg.style.height = upright
      ? `${(area.height * svg.clientWidth) / area.width}px`
      : "";
    return changed;
  }

  // The canvas covers the SVG's drawing, which it centers in its box. Its
  // edges fall on whole pixels of the screen, since Chrome darkens a pixel
  // that a blended canvas only partly covers, which shows as a line.
  function draw() {
    if (!svg.clientWidth) return;
    // The type's size depends on the area's, and the room around the drawing
    // on the type's, so the two are worked out in turn until they settle.
    const typeAt = (area: typeof AREA) => {
      const scale = Math.min(
        svg.clientWidth / area.width,
        svg.clientHeight / area.height,
      );
      return {
        scale,
        names: between(USUAL_TYPE.names, NAMES, scale),
        marks: between(USUAL_TYPE.marks, MARKS, scale),
      };
    };
    for (let tries = 0; tries < 4; tries++)
      if (!fitArea(typeAt(data.area ?? AREA))) break;
    const area = data.area ?? AREA;
    const { clientWidth, clientHeight } = svg;
    const { scale, ...type } = typeAt(area);
    if (!scale) return;
    const key = `${type.names} ${area.height}`;
    if (steady.key !== key) steady = { key, places: steadyPlaces(data, type) };
    const drawing = sideDrawing(data, turn, type, {
      was: names,
      steady: steady.places,
    });
    names = drawing.names;
    edges.innerHTML = drawing.edges;
    behind.innerHTML = drawing.behind;
    front.innerHTML = drawing.front;
    if (fadeNames(names)) drawSoon();
    layers.forEach((layer, i) =>
      layer.setAttribute("transform", drawing.layers[i]),
    );
    if (!drawStars) return;
    const box = svg.getBoundingClientRect();
    const left = box.left + (clientWidth - area.width * scale) / 2;
    const top = box.top + (clientHeight - area.height * scale) / 2;
    const pixels = devicePixelRatio;
    const [x0, y0] = [left, top].map((at) => Math.ceil(at * pixels));
    const x1 = Math.floor((left + area.width * scale) * pixels);
    const y1 = Math.floor((top + area.height * scale) * pixels);
    Object.assign(canvas.style, {
      left: `${x0 / pixels - box.left}px`,
      top: `${y0 / pixels - box.top}px`,
      width: `${(x1 - x0) / pixels}px`,
      height: `${(y1 - y0) / pixels}px`,
    });
    if (canvas.width !== x1 - x0 || canvas.height !== y1 - y0) {
      canvas.width = x1 - x0;
      canvas.height = y1 - y0;
    }
    drawStars(drawing.point, scale * pixels, [
      left * pixels - x0,
      top * pixels - y0,
    ]);
  }

  let frame = 0;
  const drawSoon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  const turnTo = (next: number) => {
    turn = turnWithin(next);
    drawSoon();
  };

  function listen() {
    let pressed: { id: number; x: number; turn: number } | undefined;
    holder.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || pressed) return;
        pressed = { id: event.pointerId, x: event.clientX, turn };
        holder.setPointerCapture(event.pointerId);
      },
      { signal },
    );
    holder.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== pressed?.id) return;
        turnTo(pressed.turn - (event.clientX - pressed.x) * DEGREES_PER_PIXEL);
      },
      { signal },
    );
    const lift = (event: PointerEvent) => {
      if (event.pointerId === pressed?.id) pressed = undefined;
    };
    holder.addEventListener("pointerup", lift, { signal });
    holder.addEventListener("pointercancel", lift, { signal });
    // Swiping left on a trackpad turns the drawing toward edge-on, as
    // dragging left does, and so does scrolling down while the stage has
    // nothing to scroll. On a short screen, scrolling up and down moves the
    // stage instead, so the reader can reach the caption without losing the
    // turn they chose.
    holder.addEventListener(
      "wheel",
      (event) => {
        const { deltaX, deltaY } = event;
        const sideways = Math.abs(deltaX) > Math.abs(deltaY);
        if (!sideways && scroller.scrollHeight > scroller.clientHeight) return;
        const pixels = [1, PIXELS_PER_LINE, holder.clientHeight][
          event.deltaMode
        ];
        const next = turnWithin(
          turn +
            ((sideways ? deltaX : deltaY) * pixels * DEGREES_PER_KEY) /
              PIXELS_PER_NOTCH,
        );
        if (next === turn) return;
        event.preventDefault();
        turnTo(next);
      },
      { passive: false, signal },
    );
    stage.addEventListener("scroll", drawSoon, { capture: true, signal });
    const resized = new ResizeObserver(drawSoon);
    resized.observe(svg);
    resized.observe(scroller);
    signal.addEventListener("abort", () => resized.disconnect());
  }

  // The images load only once the side view is first shown, and the stars
  // only once they're shown too, so a reader who never opens it, or never
  // turns its stars on, doesn't download them. The drawing fits the stage
  // and turns without waiting for them.
  let loadingStars = false;
  async function loadStars() {
    if (loadingStars) return;
    loadingStars = true;
    try {
      drawStars = await sideStars(canvas, holder.dataset.stars!, data.width);
    } catch {
      starsMissing();
      return;
    }
    // Drawn before it's shown, so the canvas never shows at its default
    // size, which can add a scrollbar that the drawing then measures.
    draw();
    canvas.hidden = false;
  }

  let started = false;
  function start() {
    if (started) return;
    started = true;
    layers.forEach(load);
    const keys = stage.querySelector("[data-side-keys]");
    if (keys) svg.setAttribute("aria-describedby", keys.id);
    listen();
    draw();
    if (starsShown && canDrawStars) void loadStars();
  }

  return {
    show: start,
    /** Shows or hides the stars, loading them the first time they're shown. */
    showStars(on: boolean) {
      starsShown = on;
      canvas.classList.toggle("invisible", !on);
      if (on && started && canDrawStars) void loadStars();
    },
    /** Turns the drawing for an arrow key, and says whether `key` was one. */
    pressKey(key: string) {
      if (!started) return false;
      if (key === "ArrowLeft") turnTo(turn + DEGREES_PER_KEY);
      else if (key === "ArrowRight") turnTo(turn - DEGREES_PER_KEY);
      else return false;
      return true;
    },
  };
}
