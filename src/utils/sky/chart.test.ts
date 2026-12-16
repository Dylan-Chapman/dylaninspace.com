import { describe, expect, it } from "vitest";
import { type Box } from "@/utils/boxes";
import {
  besideStar,
  clipSegment,
  costOfCovering,
  figures,
  isCutOff,
  lengthInside,
  linesCross,
  namePlacer,
  nudgesOf,
  otherFigures,
  outlinePath,
  pairKey,
  pathOf,
  separation,
  starAt,
  starNames,
  starsAt,
  stepToward,
  type Point,
} from "@/utils/sky/chart";

describe("otherFigures", () => {
  it("has every constellation's lines but the one named", () => {
    const others = otherFigures("Ori");
    expect(others).not.toContain(figures.Ori[0]);
    expect(others).toContain(figures.Gem[0]);
    expect(others).toHaveLength(
      Object.values(figures).flat().length - figures.Ori.length,
    );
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

describe("lengthInside", () => {
  const box = { left: 0, right: 10, top: 0, bottom: 10 };

  it("adds up the parts of the lines inside a box", () => {
    expect(
      lengthInside(
        [
          [
            [-5, 5],
            [5, 5],
            [5, 20],
          ],
          [
            [2, 2],
            [2, 4],
          ],
        ],
        box,
      ),
    ).toBe(5 + 5 + 2);
  });

  it("leaves out the pieces at a line's missing points", () => {
    expect(lengthInside([[[1, 1], undefined, [9, 9]]], box)).toBe(0);
  });
});

describe("nudgesOf", () => {
  it("moves a name up and down by less than its size, but not across", () => {
    const sirius = { x: 50, y: 50, text: "Sirius", anchor: "start" } as const;
    const nudges = nudgesOf(sirius, 4);
    expect(nudges.some(({ y }) => y < 50)).toBe(true);
    expect(nudges.some(({ y }) => y > 50)).toBe(true);
    for (const nudge of nudges) {
      expect(nudge).toEqual({ ...sirius, y: nudge.y });
      expect(Math.abs(nudge.y - 50)).toBeLessThan(4);
    }
  });
});

describe("isCutOff", () => {
  // A figure along the bottom, and a name's place above it.
  const figure: [Point, Point][] = [
    [
      [0, 10],
      [20, 10],
    ],
  ];
  const name: Point = [10, 0];

  it("finds a line between a place and the nearest part of its figure", () => {
    const across = [
      [
        [0, 5],
        [20, 5],
      ],
    ] satisfies Point[][];
    expect(isCutOff(name, figure, across)).toBe(true);
  });

  it("ignores a line off to the side", () => {
    const aside = [
      [
        [15, 0],
        [15, 9],
      ],
    ] satisfies Point[][];
    expect(isCutOff(name, figure, aside)).toBe(false);
  });

  it("ignores a line that only meets the figure at a shared star", () => {
    const fromStar = [
      [
        [10, 10],
        [30, 0],
      ],
    ] satisfies Point[][];
    expect(isCutOff(name, figure, fromStar)).toBe(false);
  });

  // A slanted figure with uneven ends, and places for its name all around it,
  // where rounding could put the nearest point a hair off the figure's line.
  const slanted: [Point, Point] = [
    [9.8, 2.7],
    [47.9, 37.05],
  ];
  const around = Array.from({ length: 21 }, (_, i) =>
    Array.from({ length: 21 }, (_, j): Point => [i * 3.1 + 1.7, j * 2.3 + 1.9]),
  ).flat();

  it("ignores another figure's line that lies along the figure", () => {
    const along = [slanted];
    expect(around.filter((at) => isCutOff(at, [slanted], along))).toEqual([]);
  });

  it("ignores a line that leaves the figure from its end star", () => {
    const fromEnd = [[slanted[1], [70.3, 22.9]]] satisfies Point[][];
    expect(around.filter((at) => isCutOff(at, [slanted], fromEnd))).toEqual([]);
  });
});

describe("costOfCovering", () => {
  const cost = costOfCovering({
    stars: [{ x: 5, y: 5, r: 1 }],
    bold: [
      [
        [20, 0],
        [20, 10],
      ],
    ],
    faint: [
      [
        [40, 0],
        [40, 10],
        [60, 10],
      ],
    ],
  });
  const at = (left: number, right: number) =>
    cost({ left, right, top: 0, bottom: 10 });

  it("costs nothing where a box covers nothing", () => {
    expect(at(10, 15)).toBe(0);
  });

  it("costs more for a star or a bold line than for any faint line", () => {
    expect(at(0, 10)).toBeGreaterThan(at(35, 60));
    expect(at(15, 25)).toBeGreaterThan(at(35, 60));
  });

  it("costs more the more a box covers", () => {
    expect(at(35, 60)).toBeGreaterThan(at(35, 45));
    expect(at(0, 25)).toBeGreaterThan(at(0, 10));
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
    expect(names.place([left, right], 4, { isClear: () => true })).toEqual([
      left,
    ]);
  });

  it("can weigh places differently for one name", () => {
    const names = namePlacer([100, 100], [], [], { cost: () => 0 });
    const cost = (box: Box) => (box.left < 50 ? 1 : 0);
    expect(names.place([left, right], 4, { cost })).toEqual([right]);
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

  it("moves a name a little up or down when none of its sides is free", () => {
    // A line along the right side's y, which a name a little higher clears.
    const cost = (box: Box) =>
      box.top < right.y && box.bottom > right.y ? 1 : 0;
    const [moved] = namePlacer([100, 100], [], [], { cost }).place([right], 4);
    expect(moved.x).toBe(right.x);
    expect(moved.y).not.toBe(right.y);
    expect(Math.abs(moved.y - right.y)).toBeLessThan(4);
  });

  it("keeps a name on a side that's free rather than moving it", () => {
    const cost = (box: Box) => (box.left < 50 ? 0 : 1);
    const names = namePlacer([100, 100], [], [], { cost });
    expect(names.place([right, left], 4)).toEqual([left]);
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

  it("pairs a group's name with each of its members that's drawn", () => {
    const alcyone = { x: 60, y: 49, r: 2 };
    const atlas = { x: 62, y: 49, r: 1 };
    const sirius = { x: 20, y: 49, r: 3 };
    const names = namePlacer([100, 100], [alcyone, atlas, sirius], []);
    names.beside([60, 49], "Pleiades", 4, {
      pair: "star-pleiades",
      members: [[60, 49], [62, 49], undefined, [70, 70]],
    });
    expect(names.pairedStars()).toEqual([
      { ...alcyone, pair: "star-pleiades" },
      { ...atlas, pair: "star-pleiades" },
      sirius,
    ]);
  });

  it("pairs no member when the group's name has no room", () => {
    const alcyone = { x: 60, y: 49, r: 2 };
    const atlas = { x: 62, y: 49, r: 1 };
    const names = namePlacer([100, 100], [alcyone, atlas], [], {
      isClear: () => false,
    });
    names.beside([60, 49], "Pleiades", 4, {
      pair: "star-pleiades",
      members: [[62, 49]],
    });
    expect(names.pairedStars()).toEqual([alcyone, atlas]);
  });
});

describe("starAt", () => {
  it("finds the star drawn at a place, within half a unit", () => {
    const vega = { x: 60, y: 49, r: 2 };
    expect(starAt([vega], [60.3, 49.2])).toBe(vega);
    expect(starAt([vega], [61, 49])).toBeUndefined();
  });

  it("finds the nearest star, though a brighter one before it is also within reach", () => {
    // Alcyone and Merope, as close as the trip's wide view draws them.
    const alcyone = { x: 60, y: 49, r: 0 };
    const merope = { x: 60.4, y: 49, r: 0 };
    expect(starAt([alcyone, merope], [60.4, 49])).toBe(merope);
  });
});

describe("starsAt", () => {
  it("finds the star at each place, skipping places with no star and places off the drawing", () => {
    const alcyone = { x: 60, y: 49, r: 2 };
    const atlas = { x: 62, y: 49, r: 1 };
    expect(
      starsAt([alcyone, atlas], [[62, 49], undefined, [70, 70], [60, 49]]),
    ).toEqual([atlas, alcyone]);
  });
});
