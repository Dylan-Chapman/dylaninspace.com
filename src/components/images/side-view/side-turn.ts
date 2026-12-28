/** Lets the reader turn the side view by dragging it or with the arrow keys, drawing it again from each turn. */
import {
  AREA,
  areaWithin,
  turnsOf,
  uprightArea,
  USUAL_TYPE,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { sideGestures } from "./gestures";
import { sideDrawing } from "./side-drawing";
import { steadyPlaces } from "./side-names";
import { nameFades } from "./name-fades";
import { sideStars } from "./side-stars";
import { UPRIGHT_USUAL_TURN } from "./turned-view";

// How many degrees each press of an arrow key turns the drawing.
const DEGREES_PER_KEY = 5;
// The sizes the names and the axis's numbers are kept between, in pixels of
// the screen, so they stay readable when the drawing fits a phone's width and
// don't crowd it when it fills a wide screen. The largest are judged by eye.
const NAMES = { smallest: 14, largest: 17.5 };
const MARKS = { smallest: 11.5, largest: 13.5 };
// How thick the lines are kept, in pixels of the screen: any thinner and
// they fade into the sky.
const LINES = { smallest: 1, largest: 1.5 };
// A stage at least this many times as tall as the drawing is wide gets the
// upright drawing.
const UPRIGHT_FROM = 1.1;
const between = (
  usual: number,
  { smallest, largest }: typeof NAMES,
  scale: number,
) => Math.min(Math.max(usual, smallest / scale), largest / scale);

/** Loads a cut-out's image, and says whether it loaded. */
const load = (image: SVGElement) =>
  new Promise<boolean>((done) => {
    image.addEventListener("load", () => done(true), { once: true });
    image.addEventListener("error", () => done(false), { once: true });
    image.setAttribute("href", image.dataset.href!);
  });

/**
 * Draws the side view on `stage` and lets the reader turn it. It calls
 * `starsMissing` if the page can't draw the stars.
 */
export function sideTurn(
  stage: HTMLElement,
  {
    starsShown,
    starsMissing,
    signal,
  }: {
    starsShown: boolean;
    starsMissing: () => void;
    signal: AbortSignal;
  },
) {
  const holder = stage.querySelector<HTMLElement>("[data-side-drawing]")!;
  const part = <T extends Element>(name: string) =>
    holder.querySelector<T>(`[data-side-${name}]`);
  const svg = holder.querySelector("svg")!;
  const edges = part("edges")!;
  const behind = part("behind")!;
  const front = part("front")!;
  const layers = [...holder.querySelectorAll<SVGElement>("[data-side-layer]")];
  const canvas = part<HTMLCanvasElement>("stars")!;
  const backdrop = svg.querySelector("rect")!;
  const surround = holder.parentElement!;
  const caption = surround.querySelector<HTMLElement>(".caption");
  const data = JSON.parse(holder.dataset.sideDrawing!) as SideDrawingData & {
    turn: number;
  };
  let turn = data.turn;
  const turnWithin = (next: number) => {
    const { least, most } = turnsOf(data);
    return Math.min(Math.max(next, least), most);
  };
  let drawStars: Awaited<ReturnType<typeof sideStars>> | undefined;
  let names: ReturnType<typeof sideDrawing>["names"] = [];
  const fadeNames = nameFades(front);
  const canDrawStars =
    "WebGL2RenderingContext" in window && Boolean(holder.dataset.stars);
  if (!canDrawStars) starsMissing();
  // The steady places depend on the type's size, so they're worked out again
  // only when it changes.
  let steady = { key: "", places: [] as ReturnType<typeof steadyPlaces> };

  function heightAboveCaption() {
    const style = getComputedStyle(surround);
    return (
      surround.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      (caption?.offsetHeight
        ? parseFloat(style.rowGap || "0") + caption.offsetHeight
        : 0)
    );
  }

  // The drawing grows into the height the stage has left above the caption,
  // so a tall screen draws its layers larger.
  function fitArea(type: TypeSizes) {
    const room = heightAboveCaption();
    const units = (AREA.width * room) / svg.clientWidth;
    const area =
      room >= UPRIGHT_FROM * svg.clientWidth
        ? uprightArea(data, units, type)
        : areaWithin(data, units, type);
    const changed = JSON.stringify(area) !== JSON.stringify(data.area);
    if (changed) {
      if (area.upright !== data.area?.upright) {
        gestures.stopCoasting();
        turn = area.upright ? UPRIGHT_USUAL_TURN : data.turn;
      }
      data.area = area;
      for (const each of [svg, front])
        each.setAttribute("viewBox", `0 0 ${area.width} ${area.height}`);
      backdrop.setAttribute("height", String(area.height));
    }
    // Under the stage's prints, the SVG is as tall as its width needs, or as
    // the stage has room for. Beside them, it fills the stage.
    const underStage = getComputedStyle(holder).flexGrow === "0";
    const fullHeight = (area.height * svg.clientWidth) / area.width;
    svg.style.height = underStage ? `${Math.min(fullHeight, room)}px` : "";
    return changed;
  }

  // The canvas covers the SVG's drawing, which it centers in its box. Its
  // edges fall on whole pixels of the screen, since Chrome darkens a pixel
  // that a blended canvas only partly covers, which shows as a line.
  function draw() {
    // With no room, there's nothing to fit the drawing to; it's drawn again
    // when the stage grows. While it's zoomed, it waits until it's back at its
    // own size, since the stars are placed by where it is on the screen.
    if (!svg.clientWidth || heightAboveCaption() <= 0 || gestures.zoomed)
      return;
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
        line: between(USUAL_TYPE.line, LINES, scale),
      };
    };
    for (let tries = 0; tries < 4; tries++)
      if (!fitArea(typeAt(data.area ?? AREA))) break;
    const area = data.area ?? AREA;
    const { clientWidth, clientHeight } = svg;
    const { scale, ...type } = typeAt(area);
    if (!scale) return;
    const key = `${type.names} ${area.height} ${area.upright}`;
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
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  };
  const turnTo = (next: number) => {
    turn = turnWithin(next);
    drawSoon();
  };

  const gestures = sideGestures(
    holder,
    part<HTMLElement>("frame")!,
    {
      get turn() {
        return turn;
      },
      get turns() {
        return turnsOf(data);
      },
      get upright() {
        return Boolean(data.area?.upright);
      },
      turnTo,
    },
    { onRest: drawSoon, signal },
  );
  const resized = new ResizeObserver(drawSoon);
  resized.observe(svg);
  resized.observe(surround);
  signal.addEventListener("abort", () => resized.disconnect());

  // The stars load only once they're first shown, so a reader who never
  // turns them on doesn't download them. The drawing fits the stage and
  // turns without waiting for them.
  let loadingStars = false;
  async function loadStars() {
    if (loadingStars || !canDrawStars) return;
    loadingStars = true;
    try {
      drawStars = await sideStars(canvas, holder.dataset.stars!, data.width);
    } catch {
      starsMissing();
      return;
    }
    // Drawn before it's shown, so the canvas never shows at its default size.
    draw();
    canvas.hidden = false;
  }

  let cutOutsMissing = layers;
  /**
   * Loads the objects cut out of the photograph that haven't loaded yet, and
   * says whether all of them have now.
   */
  async function loadCutOuts() {
    const loaded = await Promise.all(cutOutsMissing.map(load));
    cutOutsMissing = cutOutsMissing.filter((_, i) => !loaded[i]);
    return cutOutsMissing.length === 0;
  }

  /** Shows or hides the stars, loading them the first time they're shown. */
  function showStars(on: boolean) {
    canvas.classList.toggle("invisible", !on);
    if (on) void loadStars();
  }

  const keys = stage.querySelector("[data-side-keys]");
  if (keys) svg.setAttribute("aria-describedby", keys.id);
  draw();
  showStars(starsShown);

  return {
    loadCutOuts,
    showStars,
    /** Turns the drawing for an arrow key, and says whether `key` was one. */
    pressKey(key: string) {
      const way = { ArrowLeft: 1, ArrowRight: -1 }[key];
      if (!way) return false;
      gestures.stopCoasting();
      turnTo(turn + way * DEGREES_PER_KEY);
      return true;
    },
  };
}
