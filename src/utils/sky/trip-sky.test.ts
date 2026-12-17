import { describe, expect, it } from "vitest";
import { HORIZON } from "@/utils/sky/horizon-view";
import { northUp, rosette } from "@/utils/sky/test-helpers";
import { hasTrip, sideOf, tripSkyFor } from "@/utils/sky/trip-sky";
import { pixelToSky } from "@/utils/stars";

const sky = tripSkyFor(rosette, 4585, 3475, 35, "The Rosette Nebula")!;

/** The sample California Nebula's trip, found from the Pleiades. */
const california = tripSkyFor(
  {
    CRPIX1: 1000.4543,
    CRPIX2: 752.15071,
    CRVAL1: 59.906549230218275,
    CRVAL2: 36.494861141337076,
    CD1_1: 0.001064544915,
    CD1_2: 0.0004656347252,
    CD2_1: -0.0004656080301,
    CD2_2: 0.001064487931,
  },
  2000,
  1500,
  35,
  "The California Nebula",
)!;

/** Where the trip's sky puts a pixel of the Rosette's photograph. */
const placed = (x: number, y: number) => {
  const [a, b, c, d, e, f] = sky.photo;
  return [a * x + c * y + e, b * x + d * y + f];
};

describe("sideOf", () => {
  const frame = { left: 0, right: 2, top: 0, bottom: 2 };
  const name = (x: number, y: number, anchor: "start" | "middle" | "end") => ({
    x,
    y,
    text: "Rosette Nebula",
    anchor,
  });

  it("says which side of the frame a name is on, across from how it's aligned and down from its box", () => {
    expect(sideOf(name(3, 2, "start"), 3.6, frame)).toEqual([1, 0]);
    expect(sideOf(name(-1, 2, "end"), 3.6, frame)).toEqual([-1, 0]);
    expect(sideOf(name(1, -1, "middle"), 3.6, frame)).toEqual([0, -1]);
    expect(sideOf(name(3, 6, "start"), 3.6, frame)).toEqual([1, 1]);
  });

  it("keeps a corner name right of a large frame even when it starts above the frame's right part", () => {
    expect(sideOf(name(1.5, -1, "start"), 3.6, frame)).toEqual([1, -1]);
  });
});

describe("the photograph's name", () => {
  it("goes on the side of the frame the first panel puts it on", () => {
    const named = tripSkyFor(rosette, 4585, 3475, 35, "The Rosette Nebula")!;
    const name = named.names.find(({ kind }) => kind === "photograph")!;
    expect(name.text).toBe("Rosette Nebula");
    expect(name.side).not.toEqual([0, 0]);
  });
});

describe("hasTrip", () => {
  it("offers a trip for anything that climbs at least 10° from the site", () => {
    const at = (dec: number) =>
      hasTrip(northUp(100, dec, 0.001), 1000, 1000, 35);
    expect(at(5)).toBe(true);
    expect(at(-45)).toBe(true);
    expect(at(-46)).toBe(false);
  });

  it("offers no trip for a photograph that's mirrored on the sky", () => {
    expect(hasTrip(rosette, 4585, 3475, 35)).toBe(true);
    const mirrored = {
      ...rosette,
      CD1_1: -rosette.CD1_1,
      CD2_1: -rosette.CD2_1,
    };
    expect(hasTrip(mirrored, 4585, 3475, 35)).toBe(false);
  });
});

describe("tripSkyFor", () => {
  it("lays the photograph onto the sky the right way round, so the trip can arrive by zooming and turning", () => {
    const [a, b, c, d] = sky.photo;
    expect(a * d - b * c).toBeGreaterThan(0);
  });

  it("faces the way the finder chart faces, in the month it names", () => {
    expect(sky.facing).toBe("south");
    expect(sky.month).toBe("February");
  });

  it("keeps every star above the horizon", () => {
    expect(sky.stars.length).toBeGreaterThan(500);
    expect(sky.stars.every(([, y]) => y <= HORIZON)).toBe(true);
  });

  it("reaches past the first panel's edges", () => {
    const xs = sky.stars.map(([x]) => x);
    const ys = sky.stars.map(([, y]) => y);
    expect(Math.min(...xs)).toBeLessThan(-20);
    expect(Math.max(...xs)).toBeGreaterThan(220);
    expect(Math.min(...ys)).toBeLessThan(-150);
    expect(sky.top).toBe(Math.min(...ys));
  });

  it("knows where each named star is, so its name can stay beside it", () => {
    const sirius = sky.names.find(({ text }) => text === "Sirius")!;
    const [x, y] = sirius.of!;
    expect(Math.hypot(sirius.x - x, sirius.y - y)).toBeLessThan(10);
    expect(
      sky.stars.some(
        ([sx, sy, magnitude]) => sx === x && sy === y && magnitude < -1,
      ),
    ).toBe(true);
  });

  it("says where the landmark is, for the trip to keep it in sight", () => {
    const betelgeuse = sky.names.find(({ text }) => text === "Betelgeuse")!;
    expect(sky.landmark).toEqual([betelgeuse.x, betelgeuse.y]);
  });

  it("adds the landmark's name, late, when the first panel had no room for it", () => {
    const landmark = sky.names.filter(({ landmark }) => landmark);
    expect(landmark).toMatchObject([{ text: "Betelgeuse", late: true }]);
  });

  it("keeps the landmark's name from the first panel when it's there", () => {
    const pinwheel = tripSkyFor(
      northUp(210.8, 54.35, 0.0005),
      2000,
      1500,
      35,
      "The Pinwheel Galaxy",
    )!;
    const landmark = pinwheel.names.filter(
      ({ landmark, closeUp }) => landmark && !closeUp,
    );
    expect(landmark).toMatchObject([{ text: "Big Dipper" }]);
    expect(landmark.every(({ late }) => !late)).toBe(true);
  });

  it("adds the close-up's star names that the first panel doesn't have, late", () => {
    const pinwheel = tripSkyFor(
      northUp(210.8, 54.35, 0.0005),
      2000,
      1500,
      35,
      "The Pinwheel Galaxy",
    )!;
    expect(pinwheel.names.filter(({ closeUp }) => closeUp)).toMatchObject([
      { text: "Alkaid", landmark: true, late: true, pair: "star-alkaid" },
    ]);
    expect(pinwheel.stars.some(([, , , pair]) => pair === "star-alkaid")).toBe(
      true,
    );
  });

  it("leaves out the close-up's names of stars on the photograph, which go under it as it grows", () => {
    const closeUpNames = california.names
      .filter(({ closeUp }) => closeUp)
      .map(({ text }) => text);
    expect(closeUpNames).toContain("Atik");
    expect(closeUpNames).not.toContain("Menkib");
  });

  it("doesn't name a star twice when the close-up names it too", () => {
    const texts = sky.names.map(({ text }) => text);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("pairs each name with the star or lines it names, so pointing at either highlights both", () => {
    const keys = [
      ...sky.stars.map(([, , , pair]) => pair),
      ...Object.values(sky.lines)
        .flat()
        .map(({ pair }) => pair),
    ];
    expect(sky.names.map(({ pair }) => keys.includes(pair))).not.toContain(
      false,
    );
    expect(
      sky.stars.find(([, , , pair]) => pair === "star-sirius")?.[2],
    ).toBeLessThan(-1);
    expect(sky.lines.figure).toMatchObject([{ pair: "lines-monoceros" }]);
  });

  it("pairs a late landmark name with its star", () => {
    const [x, y] = sky.landmark!;
    expect(sky.stars.find(([sx, sy]) => sx === x && sy === y)?.[3]).toBe(
      "star-betelgeuse",
    );
  });

  it("pairs a group's name with each of its members", () => {
    expect(california.names.map(({ pair }) => pair)).toContain("star-pleiades");
    expect(
      california.stars.filter(([, , , pair]) => pair === "star-pleiades"),
    ).toHaveLength(6);
  });

  it("leaves unpaired the lines the first panel doesn't name", () => {
    expect(sky.lines.others.every(({ pair }) => pair === undefined)).toBe(true);
    const named = new Set(sky.names.map(({ pair }) => pair));
    for (const { pair } of sky.lines.patterns) {
      if (pair) expect(named.has(pair)).toBe(true);
    }
  });

  it("lays the photograph's middle where the first panel puts it, near the middle of the panel", () => {
    const [x, y] = placed(4585 / 2, 3475 / 2);
    expect(x).toBeCloseTo(100, 0);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(HORIZON);
  });

  it("lays the photograph at the scale a degree of sky has", () => {
    const [x0, y0] = placed(0, 3475 / 2);
    const [x1, y1] = placed(4585, 3475 / 2);
    const [ra0, dec0] = pixelToSky(rosette, 0, 3475 / 2);
    const [ra1, dec1] = pixelToSky(rosette, 4585, 3475 / 2);
    const degrees = Math.hypot(
      (ra1 - ra0) * Math.cos((dec0 * Math.PI) / 180),
      dec1 - dec0,
    );
    const across = Math.hypot(x1 - x0, y1 - y0);
    expect(across / degrees / sky.perDegree).toBeCloseTo(1, 1);
  });

  it("offers no trip for a photograph that stays low", () => {
    expect(
      tripSkyFor(northUp(100, -60, 0.001), 1000, 1000, 35, "A photograph"),
    ).toBe(undefined);
  });
});
