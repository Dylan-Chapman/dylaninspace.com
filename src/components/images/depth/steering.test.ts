/** What the keys, the slider and the pointer head for, and that they choose the same trip. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseTrip } from "./choose-trip";
import { createMotion } from "./motion";
import type { Destination } from "./object-trip";
import { projectionFor } from "./projection";
import { createSteering } from "./steering";
import { travelFor } from "./travel";

afterEach(() => {
  vi.unstubAllGlobals();
});

const destinationAt = (
  name: string,
  distance: number,
  x: number,
  y: number,
): Destination => {
  const outline = { x, y, rx: 500, ry: 500, rotation: 0 };
  return { name, label: name, distance, outline, each: [outline] };
};
const near = destinationAt("the near nebula", 1200, 1000, 2700);
const far = destinationAt("the far nebula", 11_000, 3600, 900);

/** The photograph at the near nebula's distance, seen from Earth. */
function atEarth(
  chosenNow?: Destination | (() => Destination | undefined),
  mouse = { x: 800, y: 400 },
) {
  const chosen = typeof chosenNow === "function" ? chosenNow : () => chosenNow;
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  let frame: FrameRequestCallback = () => {};
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => {
    frame = next;
    return 1;
  });
  const travel = travelFor(near.distance, 28000);
  const stage = {
    width: 1600,
    height: 800,
    clientWidth: 1600,
    clientHeight: 800,
  };
  const projection = projectionFor(
    {
      width: 4600,
      height: 3500,
      distance: near.distance,
      plateSolve: {
        CRPIX1: 2300,
        CRPIX2: 1750,
        CRVAL1: 98,
        CRVAL2: 5,
        CD1_1: 1 / 3000,
        CD1_2: 0,
        CD2_1: 0,
        CD2_2: 1 / 3000,
      },
    },
    stage,
    travel,
  );
  const motion = createMotion(
    { along: 0, x: 2300, y: 1750 },
    {
      travel,
      projection,
      onMove() {},
      onFrame() {
        trips.afterFrame();
        return false;
      },
    },
  );
  const steering = createSteering(motion, {
    targets: () => chosen()?.each ?? [],
    targetAt: ({ x }) => chosen()?.each.find((outline) => outline.x === x),
  });
  if (chosen()) steering.objectChosen();
  let headed = near;
  let pointed = near;
  const trips = chooseTrip(
    {
      destinations: [near, far],
      current: near,
      choosing: true,
      onSetOff: (to) => (headed = to),
      onPoint: (to) => (pointed = to),
      onNotice() {},
    },
    {
      motion,
      projection,
      travel,
      stage,
      steering,
      mouseAt: () => mouse,
      viewed: () => ({}),
      signal: new AbortController().signal,
    },
  );
  return {
    motion,
    steering,
    async headedAfter(ms: number) {
      for (let now = 16; now <= ms && headed === near; now += 16) {
        frame(now);
        await Promise.resolve();
      }
      return headed;
    },
    pointedTo() {
      trips.point();
      return pointed;
    },
  };
}

type Way = (view: ReturnType<typeof atEarth>) => void;
const ways: [string, Way][] = [
  ["+", ({ steering }) => steering.stepTo(0.05)],
  ["End", ({ steering }) => steering.glideTo(1)],
  ["the slider", ({ steering }) => steering.glideTo(0.4)],
];

describe("leaving Earth without a pointer", () => {
  it.each(ways)("takes the chosen object's trip with %s", async (_, travel) => {
    const view = atEarth(far);
    travel(view);
    expect(await view.headedAfter(3000)).toBe(far);
  });

  it.each(ways)(
    "goes straight ahead with %s when nothing is chosen",
    async (_, travel) => {
      const view = atEarth();
      travel(view);
      expect(await view.headedAfter(3000)).toBe(near);
      expect(view.motion.wanted.x).toBe(2300);
    },
  );
});

describe("what traveling forward without a pointer heads for", () => {
  it("is the chosen object, until the reader moves the view sideways", () => {
    const { steering } = atEarth(far);
    expect(steering.headingFor()).toBe(far.outline);
    steering.steer();
    expect(steering.headingFor()).toBeUndefined();
    steering.objectChosen();
    expect(steering.headingFor()).toBe(far.outline);
  });

  it("is still that object after a scroll or pinch toward it, but not toward something else", () => {
    const { steering } = atEarth(far);
    steering.steer({ forward: true, at: { x: 3600, y: 900 } });
    expect(steering.headingFor()).toBe(far.outline);
    steering.steer({ forward: true, at: { x: 300, y: 600 } });
    expect(steering.headingFor()).toBeUndefined();
  });
});

describe("what a trip to several objects heads for", () => {
  const [first, second] = [near.outline!, far.outline!];
  const pair = { ...far, each: [first, second] };

  it("is the first of them, or the one the reader last traveled toward", () => {
    const { steering } = atEarth(pair);
    expect(steering.headingFor()).toBe(first);
    steering.steer({ forward: true, at: { x: second.x, y: second.y } });
    expect(steering.headingFor()).toBe(second);
  });

  it("is still the one the reader aimed at when choosing the trip opens a new view", () => {
    const last = atEarth().steering;
    last.steer({ forward: true, at: { x: second.x, y: second.y } });
    const next = atEarth(pair).steering;
    next.carryOn(last.aim);
    expect(next.headingFor()).toBe(second);
  });

  it("is the first of them again after a view the reader was leaving", () => {
    const last = atEarth().steering;
    last.steer({ forward: false, at: { x: second.x, y: second.y } });
    const next = atEarth(pair).steering;
    next.carryOn(last.aim);
    expect(next.headingFor()).toBe(first);
  });
});

describe("where the reader is told they would go from Earth", () => {
  it("is the chosen object's trip while the mouse rests elsewhere", () => {
    expect(atEarth(far).pointedTo()).toBe(far);
  });

  it("follows the mouse again once the object is deselected", () => {
    let chosen: Destination | undefined = near;
    const view = atEarth(() => chosen, { x: 1080, y: 206 });
    expect(view.pointedTo()).toBe(near);
    chosen = undefined;
    view.steering.noObjectChosen();
    expect(view.pointedTo()).toBe(far);
  });

  it("follows the mouse again once it moves", () => {
    const view = atEarth(far);
    view.steering.mouseMoved();
    expect(view.pointedTo()).toBe(near);
  });
});
