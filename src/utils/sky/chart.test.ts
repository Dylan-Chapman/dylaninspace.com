import { describe, expect, it } from "vitest";
import {
  besideStar,
  clipSegment,
  isInside,
  linesCross,
  namePlacer,
  outlinePath,
  pairKey,
  pathOf,
  separation,
  stepToward,
  starNames,
  starRadius,
} from "@/utils/sky/chart";

describe("starRadius", () => {
  it("draws the faintest stars shown smallest, and each magnitude brighter larger", () => {
    expect(starRadius(4.5, 4.5)).toBe(0.6);
    expect(starRadius(3.5, 4.5)).toBe(0.9);
    expect(starRadius(-1.5, 4.5)).toBe(2.4);
    expect(starRadius(-1.5, 4.5, 0.2)).toBe(1.8);
  });
});

describe("pairKey", () => {
  it("keys a name by what it names and a plain form of the name", () => {
    expect(pairKey("star", "Betelgeuse")).toBe("star-betelgeuse");
    expect(pairKey("lines", "Big Dipper")).toBe("lines-big-dipper");
    expect(pairKey("star", "Alcyóne")).toBe("star-alcyone");
  });

  it("keeps a star apart from lines of the same name", () => {
    expect(pairKey("star", "Polaris")).not.toBe(pairKey("lines", "Polaris"));
  });
});

describe("pathOf", () => {
  const place = ([x, y]: [number, number]) => [x, y] as [number, number];

  it("draws each line through its points", () => {
    expect(
      pathOf(
        [
          [
            [10, 10],
            [20, 30],
          ],
        ],
        place,
      ),
    ).toBe("M10 10L20 30");
  });

  it("leaves out lines that never cross the panel", () => {
    expect(
      pathOf(
        [
          [
            [-50, -50],
            [-20, -30],
          ],
        ],
        place,
      ),
    ).toBe("");
  });
});

describe("outlinePath", () => {
  it("closes the outline", () => {
    expect(
      outlinePath([
        [0, 0],
        [10, 0],
        [10, 10],
      ]),
    ).toMatch(/Z$/);
  });
});

describe("separation", () => {
  it("measures the angle between two points on the sky", () => {
    expect(separation([0, 0], [90, 0])).toBeCloseTo(90, 6);
    expect(separation([10, 89], [190, 89])).toBeCloseTo(2, 6);
    expect(separation([98, 5], [98, 5])).toBe(0);
  });
});

describe("stepToward", () => {
  it("steps along the shortest way across the sky", () => {
    const [ra, dec] = stepToward([0, 0], [90, 0], 30);
    expect(ra).toBeCloseTo(30, 6);
    expect(dec).toBeCloseTo(0, 6);
    const [, up] = stepToward([0, 0], [0, 80], 10);
    expect(up).toBeCloseTo(10, 6);
  });

  it("goes the short way round, across 0h", () => {
    expect(stepToward([350, 0], [10, 0], 5)[0]).toBeCloseTo(355, 6);
  });

  it("stops at the point it steps toward", () => {
    expect(stepToward([0, 0], [3, 0], 10)).toEqual([3, 0]);
  });
});

describe("starNames", () => {
  it("gives each name to one star", () => {
    const names = starNames.map(([, , , name]) => name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("clipSegment", () => {
  const box = { left: 0, right: 10, top: 0, bottom: 10 };

  it("keeps the part of a piece inside a box", () => {
    expect(clipSegment([-5, 5], [5, 5], box)).toEqual([
      [0, 5],
      [5, 5],
    ]);
    expect(clipSegment([-10, -10], [20, 20], box)).toEqual([
      [0, 0],
      [10, 10],
    ]);
  });

  it("keeps a piece wholly inside as it is", () => {
    expect(clipSegment([2, 3], [4, 5], box)).toEqual([
      [2, 3],
      [4, 5],
    ]);
  });

  it("gives nothing for a piece that misses the box", () => {
    expect(clipSegment([-5, -5], [-1, 20], box)).toBeUndefined();
  });
});

describe("linesCross", () => {
  const box = { left: 10, right: 20, top: 10, bottom: 20 };

  it("finds a line that passes through a box, even with no point inside it", () => {
    expect(
      linesCross(
        [
          [
            [0, 15],
            [30, 15],
          ],
        ],
        box,
      ),
    ).toBe(true);
    expect(
      linesCross(
        [
          [
            [0, 0],
            [30, 30],
          ],
        ],
        box,
      ),
    ).toBe(true);
  });

  it("finds a line that ends inside a box", () => {
    expect(
      linesCross(
        [
          [
            [0, 15],
            [15, 15],
          ],
        ],
        box,
      ),
    ).toBe(true);
  });

  it("passes over a line that misses a box", () => {
    expect(
      linesCross(
        [
          [
            [0, 25],
            [30, 25],
          ],
        ],
        box,
      ),
    ).toBe(false);
    // Past the corner, though it spans the box both ways.
    expect(
      linesCross(
        [
          [
            [0, 18],
            [18, 0],
          ],
        ],
        box,
      ),
    ).toBe(false);
  });

  it("treats a line's missing point as a break in it", () => {
    expect(linesCross([[[0, 15], undefined, [30, 15]]], box)).toBe(false);
  });
});

describe("isInside", () => {
  const diamond: [number, number][] = [
    [10, 0],
    [20, 10],
    [10, 20],
    [0, 10],
  ];

  it("finds points inside an outline", () => {
    expect(isInside([10, 10], diamond)).toBe(true);
    expect(isInside([4, 10], diamond)).toBe(true);
  });

  it("finds points outside it, even inside the box around it", () => {
    expect(isInside([2, 2], diamond)).toBe(false);
    expect(isInside([30, 10], diamond)).toBe(false);
  });
});

describe("besideStar", () => {
  it("tries the four sides of a star first, then the corners between them", () => {
    const sides = besideStar({ x: 50, y: 50, r: 1 }, "Vega");
    expect(sides.map(({ anchor }) => anchor)).toEqual([
      "start",
      "end",
      "middle",
      "middle",
      "start",
      "end",
      "start",
      "end",
    ]);
    const [, , , , aboveRight, , belowRight] = sides;
    expect(aboveRight.y).toBeLessThan(50);
    expect(belowRight.y).toBeGreaterThan(50);
  });
});

describe("namePlacer", () => {
  const right = { x: 50, y: 50, text: "Sirius", anchor: "start" } as const;
  const left = { x: 40, y: 50, text: "Sirius", anchor: "end" } as const;

  it("takes the first side with room", () => {
    const names = namePlacer([100, 100], [], []);
    expect(names.place([right, left], 4)).toEqual([right]);
  });

  it("moves to the next side when the first covers a name placed before", () => {
    const names = namePlacer([100, 100], [], []);
    names.place([right], 4);
    expect(names.place([right, left], 4)).toEqual([left]);
  });

  it("keeps a name inside the drawing", () => {
    const names = namePlacer([60, 100], [], []);
    expect(names.place([right, left], 4)).toEqual([left]);
  });

  it("keeps a name off the boxes the drawing marks", () => {
    const box = { left: 48, right: 70, top: 40, bottom: 60 };
    const names = namePlacer([100, 100], [], [box]);
    expect(names.place([right, left], 4)).toEqual([left]);
  });

  it("leaves out the places a drawing rules out", () => {
    const names = namePlacer([100, 100], [], [], {
      isClear: (box) => box.left >= 50,
    });
    expect(names.place([left, right], 4)).toEqual([right]);
  });

  it("can rule out different places for one name", () => {
    const names = namePlacer([100, 100], [], [], {
      isClear: (box) => box.left >= 50,
    });
    expect(names.place([left, right], 4, () => true)).toEqual([left]);
  });

  it("moves to a later side that costs less, such as one off a line", () => {
    const names = namePlacer([100, 100], [], [], {
      cost: (box) => (box.left >= 50 ? 1 : 0),
    });
    expect(names.place([right, left], 4)).toEqual([left]);
  });

  it("takes the first side that costs least when none is free", () => {
    const names = namePlacer([100, 100], [], [], { cost: () => 1 });
    expect(names.place([right, left], 4)).toEqual([right]);
  });

  it("lets a name cover its own star, but not another bright one", () => {
    // Deneb's name to its right would cover Vega.
    const deneb = { x: 47, y: 49, r: 2 };
    const vega = { x: 60, y: 49, r: 2 };
    const names = namePlacer([100, 100], [deneb, vega], []);
    expect(names.beside([60, 49], "Vega", 4)[0].anchor).toBe("start");
    expect(names.beside([47, 49], "Deneb", 4)[0].anchor).not.toBe("start");
  });

  it("lets a name cover a faint star", () => {
    const faint = { x: 53, y: 49, r: 1 };
    const names = namePlacer([100, 100], [faint], []);
    expect(names.place([right], 4)).toEqual([right]);
  });

  it("pairs a name with the star it's placed beside", () => {
    const vega = { x: 60, y: 49, r: 2 };
    const deneb = { x: 20, y: 49, r: 2 };
    const names = namePlacer([100, 100], [vega, deneb], []);
    const [name] = names.beside([60, 49], "Vega", 4, { pair: "star-vega" });
    expect(name.pair).toBe("star-vega");
    expect(names.pairedStars()).toEqual([
      { ...vega, pair: "star-vega" },
      deneb,
    ]);
  });

  it("pairs no star when the name has no room", () => {
    const vega = { x: 60, y: 49, r: 2 };
    const names = namePlacer([100, 100], [vega], [], {
      isClear: () => false,
    });
    expect(names.beside([60, 49], "Vega", 4, { pair: "star-vega" })).toEqual(
      [],
    );
    expect(names.pairedStars()).toEqual([vega]);
  });

  it("leaves a name unpaired when no star is drawn where it goes", () => {
    const names = namePlacer([100, 100], [], []);
    const [name] = names.beside([60, 49], "Vega", 4, { pair: "star-vega" });
    expect(name.pair).toBeUndefined();
  });
});
