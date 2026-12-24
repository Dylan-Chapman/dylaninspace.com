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
import { coasted, dragSpeed, hasStopped } from "./flick";
import { pinchZoom } from "./pinch-zoom";
import { sideDrawing } from "./side-drawing";
import { steadyPlaces } from "./side-names";
import { nameFades } from "./name-fades";
import { sideStars } from "./side-stars";
import { UPRIGHT_USUAL_TURN } from "./turned-view";
import { wheelTurned } from "./wheel";

// How many degrees the drawing turns for each pixel the pointer moves, and
// for each press of an arrow key. On a narrow screen it turns farther for
// each pixel, so one drag across this share of the drawing always turns it
// all the way. Judged by eye.
const DEGREES_PER_PIXEL = 0.12;
const WHOLE_TURN_DRAG = 0.7;
// Turning an upright drawing by a degree leans its axis about a degree and a
// half on the screen, so this keeps the axis leaning as far as the finger
// goes around. Within this share of the drawing's width from its middle, a
// drag turns it less, so it doesn't spin.
const TURN_PER_WHEEL_DEGREE = 0.7;
const WHEEL_STEADY_WITHIN = 0.2;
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
  const scroller = holder.parentElement!;
  const caption = scroller.querySelector<HTMLElement>(".caption");
  const data = JSON.parse(holder.dataset.sideDrawing!) as SideDrawingData & {
    turn: number;
  };
  let turn = data.turn;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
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

  // The drawing grows into the height the stage has left above the caption,
  // so a tall screen draws its layers larger.
  function fitArea(type: TypeSizes) {
    const style = getComputedStyle(scroller);
    const room =
      scroller.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      (caption?.offsetHeight
        ? parseFloat(style.rowGap || "0") + caption.offsetHeight
        : 0);
    const units = (AREA.width * room) / svg.clientWidth;
    const area =
      room >= UPRIGHT_FROM * svg.clientWidth
        ? uprightArea(units, type)
        : areaWithin(data, units, type);
    const changed = JSON.stringify(area) !== JSON.stringify(data.area);
    if (changed) {
      if (area.upright !== data.area?.upright)
        turn = area.upright ? UPRIGHT_USUAL_TURN : data.turn;
      data.area = area;
      for (const each of [svg, front])
        each.setAttribute("viewBox", `0 0 ${area.width} ${area.height}`);
      backdrop.setAttribute("height", String(area.height));
    }
    // On a screen held upright the SVG's height follows its width, which a
    // scrollbar narrows, so it's set in pixels: otherwise a scrollbar would
    // make room for itself and stay. Beside the prints, it fills the stage.
    const underStage = getComputedStyle(holder).flexGrow === "0";
    svg.style.height = underStage
      ? `${(area.height * svg.clientWidth) / area.width}px`
      : "";
    return changed;
  }

  // The canvas covers the SVG's drawing, which it centers in its box. Its
  // edges fall on whole pixels of the screen, since Chrome darkens a pixel
  // that a blended canvas only partly covers, which shows as a line.
  function draw() {
    // It's drawn again once it's back at its own size, since the stars are
    // placed by where the drawing is on the screen.
    if (!svg.clientWidth || pinch.zoomed) return;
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

  let pinch: { readonly zoomed: boolean } = { zoomed: false };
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

  const degreesPerPixel = () => {
    const { least, most } = turnsOf(data);
    const wholeDrag = WHOLE_TURN_DRAG * svg.clientWidth;
    return Math.max(DEGREES_PER_PIXEL, (most - least) / wholeDrag);
  };

  // An upright drawing turns like a steering wheel around its middle, so
  // whichever part of it is held follows the finger. Across a wide screen,
  // the near end of the axis follows the pointer from side to side.
  const turnedBy = (from: PointerEvent, to: PointerEvent) => {
    if (!data.area?.upright)
      return (from.clientX - to.clientX) * degreesPerPixel();
    const { left, top, width, height } = svg.getBoundingClientRect();
    const spot = ({ clientX: x, clientY: y }: PointerEvent) => ({ x, y });
    const middle = { x: left + width / 2, y: top + height / 2 };
    const steadyWithin = WHEEL_STEADY_WITHIN * width;
    return (
      TURN_PER_WHEEL_DEGREE *
      wheelTurned(spot(from), spot(to), middle, steadyWithin)
    );
  };

  let coasting = 0;
  const stopCoasting = () => cancelAnimationFrame(coasting);
  signal.addEventListener("abort", stopCoasting);
  function coast(speed: number) {
    if (!speed || reducedMotion.matches) return;
    const from = turn;
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = Math.max(now - start, 0);
      const next = from + coasted(speed, elapsed);
      turnTo(next);
      if (turn === next && !hasStopped(speed, elapsed))
        coasting = requestAnimationFrame(step);
    };
    coasting = requestAnimationFrame(step);
  }

  function listen() {
    let pressed: PointerEvent | undefined;
    const speed = dragSpeed();
    const stopTurning = () => {
      pressed = undefined;
      stopCoasting();
    };
    pinch = pinchZoom(holder, part<HTMLElement>("frame")!, {
      onStart: stopTurning,
      onRest: drawSoon,
      signal,
    });
    holder.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || pressed || pinch.zoomed) return;
        stopCoasting();
        speed.restart();
        pressed = event;
        holder.setPointerCapture(event.pointerId);
      },
      { signal },
    );
    holder.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== pressed?.pointerId) return;
        turnTo(turn + turnedBy(pressed, event));
        pressed = event;
        speed.remember(event.timeStamp, turn);
      },
      { signal },
    );
    const lift = (event: PointerEvent) => {
      if (event.pointerId !== pressed?.pointerId) return;
      pressed = undefined;
      if (event.type === "pointerup") coast(speed.at(event.timeStamp));
    };
    holder.addEventListener("pointerup", lift, { signal });
    holder.addEventListener("pointercancel", lift, { signal });
    stage.addEventListener("scroll", drawSoon, { capture: true, signal });
    const resized = new ResizeObserver(drawSoon);
    resized.observe(svg);
    resized.observe(scroller);
    signal.addEventListener("abort", () => resized.disconnect());
  }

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
    // Drawn before it's shown, so the canvas never shows at its default
    // size, which can add a scrollbar that the drawing then measures.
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
  listen();
  draw();
  showStars(starsShown);

  return {
    loadCutOuts,
    showStars,
    /** Turns the drawing for an arrow key, and says whether `key` was one. */
    pressKey(key: string) {
      const way = { ArrowLeft: 1, ArrowRight: -1 }[key];
      if (!way) return false;
      stopCoasting();
      turnTo(turn + way * DEGREES_PER_KEY);
      return true;
    },
  };
}
