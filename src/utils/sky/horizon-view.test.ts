import { describe, expect, it } from "vitest";
import { overlaps } from "@/utils/boxes";
import {
  boxOf,
  circleBox,
  distance,
  figures,
  isCutOff,
  lengthInside,
  linesCross,
  midpointOfBox,
  type Point,
} from "@/utils/sky/chart";
import { closeUp } from "@/utils/sky/finder-chart";
import { howToFind } from "@/utils/sky/finding";
import {
  FADE_SIDE,
  FADE_TOP,
  HORIZON,
  NAME_SIZE,
  PHOTOGRAPH_NAME_SIZE,
  STAR_NAME_SIZE,
  WIDE,
  groundView,
  horizonView,
  patternsBeside,
  photographNameOf,
  type HorizonView,
} from "@/utils/sky/horizon-view";
import { landmarks, patterns } from "@/utils/sky/landmarks";
import { rosette as rosetteSolve } from "@/utils/sky/test-helpers";

// The title for views whose photograph's name the test doesn't check.
const title = "A photograph";
const rosette = horizonView(
  [98, 5],
  "Mon",
  35,
  closeUp(rosetteSolve, 4585, 3475, "Mon", 35),
  "The Rosette Nebula",
);
const unmarked = { area: { x: -10, y: -10, size: 1 } };
const landmark = (label: string) =>
  landmarks.find((landmark) => landmark.label === label)!;
const namesIn = (view: HorizonView) => view.names.map(({ text }) => text);

describe("photographNameOf", () => {
  it("drops a leading “The”, as an atlas names an object", () => {
    expect(photographNameOf("The Rosette Nebula")).toBe("Rosette Nebula");
    expect(photographNameOf("Lower’s Nebula")).toBe("Lower’s Nebula");
    expect(photographNameOf("Theta Orionis")).toBe("Theta Orionis");
  });
});

describe("horizonView", () => {
  it("faces south toward the Rosette, with it straight ahead and above the horizon", () => {
    expect(rosette.facing).toBe("south");
    const [x, y] = rosette.target;
    expect(x).toBeCloseTo(WIDE / 2, 1);
    expect(y).toBeLessThan(HORIZON);
    const south = rosette.compass.find(({ text }) => text === "S")!;
    expect(south.x).toBeCloseTo(WIDE / 2, 1);
  });

  it("faces north toward a galaxy near the pole", () => {
    // Bode's Galaxy.
    expect(horizonView([148.9, 69.1], "UMa", 35, unmarked, title).facing).toBe(
      "north",
    );
  });

  it("shows sky past the zenith above a photograph overhead, as it does above one low in the south", () => {
    // The California Nebula, which passes just north of overhead.
    const overhead = horizonView([59.9, 36.5], "Per", 35, unmarked, title);
    expect(Math.abs(overhead.target[1] - rosette.target[1])).toBeLessThan(2);
  });

  it("puts east to the left facing south", () => {
    const east = rosette.compass.find(({ text }) => text === "SE")!;
    expect(east.x).toBeLessThan(WIDE / 2);
  });

  it("names the patterns and bright stars in view, and the photograph's constellation", () => {
    expect(rosette.names.map(({ text }) => text)).toEqual(
      expect.arrayContaining(["Monoceros", "Orion"]),
    );
    expect(rosette.starNames.map(({ text }) => text)).toEqual(
      expect.arrayContaining(["Betelgeuse", "Sirius", "Procyon"]),
    );
  });

  it("leaves out a star too low in the south to see", () => {
    expect(rosette.starNames.map(({ text }) => text)).not.toContain("Canopus");
  });

  it("names a pattern only when most of it is in view", () => {
    // Facing north toward the California Nebula, with a corner of Orion
    // overhead.
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked, title);
    expect(california.names.map(({ text }) => text)).not.toContain("Orion");
  });

  it("names the pattern “Finding it” starts from, even with only some of it in view", () => {
    // Below Elnath, at the tip of Taurus's horn, with most of Auriga above
    // the view.
    const point: Point = [85, 20];
    expect(
      namesIn(horizonView(point, "Tau", 35, unmarked, title)),
    ).not.toContain("Auriga");
    expect(
      namesIn(
        horizonView(
          point,
          "Tau",
          35,
          {
            ...unmarked,
            landmark: landmark("Elnath"),
          },
          title,
        ),
      ),
    ).toContain("Auriga");
  });

  it("names the pattern “Finding it” starts from before the photograph's constellation", () => {
    // Facing Cepheus, starting from Fawaris, at one end of the Northern
    // Cross's arms.
    const point: Point = [302.2, 60.1];
    const fawaris = { ...unmarked, landmark: landmark("Fawaris") };
    const unpatterned = { ...fawaris.landmark, pattern: undefined };
    expect(namesIn(horizonView(point, "Cep", 35, fawaris, title))[0]).toBe(
      "Northern Cross",
    );
    expect(
      namesIn(
        horizonView(
          point,
          "Cep",
          35,
          { ...unmarked, landmark: unpatterned },
          title,
        ),
      )[0],
    ).toBe("Cepheus");
  });

  it("widens to take in the landmark “Finding it” starts from, clear of the faded edges with room above for its name", () => {
    // Two fists below Algenib, which is above the usual view.
    const point: Point = [0, -6];
    const algenib = landmark("Algenib");
    expect(groundView(point, 35).place(algenib.point)![1]).toBeLessThan(0);
    const [x, y] = groundView(point, 35, algenib.point).place(algenib.point)!;
    expect(x).toBeGreaterThanOrEqual(FADE_SIDE);
    expect(x).toBeLessThanOrEqual(WIDE - FADE_SIDE);
    expect(y).toBeGreaterThanOrEqual(FADE_TOP + NAME_SIZE);
    expect(
      namesIn(
        horizonView(
          point,
          "Psc",
          35,
          { ...unmarked, landmark: algenib },
          title,
        ),
      ),
    ).toContain("Great Square");
  });

  it("names the photograph beside its frame, clear of the frame, before any other name", () => {
    const enlarged = closeUp(rosetteSolve, 4585, 3475, "Mon", 35);
    const named = horizonView(
      [98, 5],
      "Mon",
      35,
      enlarged,
      "The Rosette Nebula",
    );
    const name = named.photographName!;
    expect(name.text).toBe("Rosette Nebula");
    const box = boxOf(name, PHOTOGRAPH_NAME_SIZE);
    const frame = enlarged.frameBoundsInView;
    expect(overlaps(box, frame)).toBe(false);
    expect(distance(midpointOfBox(box), midpointOfBox(frame))).toBeLessThan(20);
    expect(
      named.names.every((other) => !overlaps(boxOf(other, NAME_SIZE), box)),
    ).toBe(true);
    expect(
      named.starNames.every(
        (other) => !overlaps(boxOf(other, STAR_NAME_SIZE), box),
      ),
    ).toBe(true);
  });

  it("numbers the close-up's area at its top-left corner when that corner is clear", () => {
    const clear = { x: 150, y: 20, size: 10 };
    expect(
      horizonView([98, 5], "Mon", 35, { area: clear }, title).areaNumber,
    ).toEqual(expect.objectContaining({ x: 150, anchor: "start", text: "2" }));
  });

  it("moves the area's number to another corner when a star or line is in the way", () => {
    // The Pinwheel Galaxy, with Alkaid just below its area's top-left corner.
    const pinwheel = horizonView(
      [210.8, 54.35],
      "UMa",
      35,
      {
        area: { x: 94.32, y: 20.21, size: 11.37 },
      },
      title,
    );
    expect(pinwheel.areaNumber).toEqual(
      expect.objectContaining({ x: 94.32 + 11.37, anchor: "end" }),
    );
  });

  it("doesn't name a pattern twice when it's the photograph's constellation", () => {
    const orion = horizonView([84, -5.4], "Ori", 35, unmarked, title);
    expect(orion.names.filter(({ text }) => text === "Orion")).toHaveLength(1);
  });

  it("keeps names apart, inside the view and above the horizon", () => {
    const boxes = [
      ...rosette.names.map((label) => boxOf(label, NAME_SIZE)),
      ...rosette.starNames.map((label) => boxOf(label, STAR_NAME_SIZE)),
    ];
    boxes.forEach((box, i) => {
      expect(box.left).toBeGreaterThan(0);
      expect(box.right).toBeLessThan(WIDE);
      expect(box.bottom).toBeLessThan(HORIZON);
      boxes.slice(i + 1).forEach((other) => {
        expect(overlaps(box, other)).toBe(false);
      });
    });
  });
});

describe("horizonView's names", () => {
  const pinwheelCenter: Point = [210.8, 54.35];
  const pinwheel = horizonView(pinwheelCenter, "UMa", 35, unmarked, title);
  const placeFor = (center: Point, landmark?: Point) =>
    groundView(center, 35, landmark).place;
  const placedLines = (
    lines: Point[][],
    place: (point: Point) => Point | undefined,
  ) => lines.map((line) => line.map(place));
  const boldLines = (center: Point, constellation: string) =>
    placedLines(
      [
        ...patterns
          .filter((pattern) => pattern.constellation !== constellation)
          .flatMap(({ lines }) => lines),
        ...figures[constellation],
      ],
      placeFor(center),
    );

  it("keeps star names off the patterns' lines when another side has room", () => {
    // Facing north toward the Pinwheel, Pollux's and Deneb's names would
    // otherwise go on their right, across Gemini and the Northern Cross.
    const lines = boldLines(pinwheelCenter, "UMa");
    for (const text of ["Pollux", "Deneb"]) {
      const name = pinwheel.starNames.find((label) => label.text === text)!;
      expect(linesCross(lines, boxOf(name, STAR_NAME_SIZE))).toBe(false);
    }
  });

  it("keeps a pattern's name off the stars when there's room", () => {
    // Facing north toward the California Nebula, the Big Dipper's name fits
    // inside its bowl only by covering one of its stars.
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked, title);
    const name = california.names.find(({ text }) => text === "Big Dipper")!;
    const box = boxOf(name, NAME_SIZE);
    expect(
      california.stars.some((star) => overlaps(box, circleBox(star))),
    ).toBe(false);
  });

  it("puts a name where it covers least when every place nearer crosses a line", () => {
    // The Northern Cross shares Deneb with the Summer Triangle, so their lines
    // leave no clear place near the cross's middle.
    const name = pinwheel.names.find(({ text }) => text === "Northern Cross")!;
    const lines = boldLines(pinwheelCenter, "UMa");
    expect(lengthInside(lines, boxOf(name, NAME_SIZE))).toBeLessThan(2);
  });

  it("finds the Northern Cross a place clear of the stars facing the Pinwheel", () => {
    // Every place around the cross covers a star until it moves a little up
    // or down.
    const name = pinwheel.names.find(({ text }) => text === "Northern Cross")!;
    const box = boxOf(name, NAME_SIZE);
    expect(pinwheel.stars.some((star) => overlaps(box, circleBox(star)))).toBe(
      false,
    );
  });

  it("keeps a pattern's name on the same side of another pattern's lines as its own", () => {
    // The Summer Triangle's line from Vega to Altair runs beside the
    // Northern Cross, which shares Deneb with it.
    const linesOf = (name: string) =>
      placedLines(
        patterns.find((pattern) => pattern.name === name)!.lines,
        placeFor(pinwheelCenter),
      );
    const pieces = linesOf("Northern Cross").flatMap((line) =>
      line.slice(1).map((to, i): [Point, Point] => [line[i]!, to!]),
    );
    const name = pinwheel.names.find(({ text }) => text === "Northern Cross")!;
    expect(
      isCutOff(
        midpointOfBox(boxOf(name, NAME_SIZE)),
        pieces,
        linesOf("Summer Triangle"),
      ),
    ).toBe(false);
  });

  it("keeps names out of the view's faded edges when there's room farther in", () => {
    // Regulus is near the Pinwheel view's left edge, and Altair near its
    // right, so each name goes on the side of its star toward the middle.
    const name = (text: string) =>
      pinwheel.starNames.find((label) => label.text === text)!;
    expect(name("Regulus").anchor).toBe("start");
    expect(name("Altair").anchor).toBe("end");
  });

  it("names a constellation near the middle of its lines, not off at one end", () => {
    // The Rosette as its page shows it, found from Betelgeuse. Monoceros is
    // wide and faint, and the close-up's area and the names around it take
    // the places beside its outer edges.
    const from = howToFind([98, 5], 35)!.from;
    const found = closeUp(rosetteSolve, 4585, 3475, "Mon", 35, from);
    const view = horizonView([98, 5], "Mon", 35, found, title);
    const monoceros = view.names.find(({ text }) => text === "Monoceros")!;
    const { left, right } = boxOf(monoceros, NAME_SIZE);
    const place = placeFor([98, 5], from.point);
    const xs = figures.Mon.flat().flatMap((point) => place(point)?.[0] ?? []);
    expect((left + right) / 2).toBeGreaterThan(Math.min(...xs));
    expect((left + right) / 2).toBeLessThan(Math.max(...xs));
  });
});

describe("patternsBeside", () => {
  it("leaves out the pattern that is the photograph's constellation, drawn as its figure", () => {
    const names = (constellation: string) =>
      patternsBeside(constellation).map(({ name }) => name);
    expect(names("Ori")).not.toContain("Orion");
    expect(names("Mon")).toContain("Orion");
  });

  it("keeps a pattern that is only part of the constellation", () => {
    expect(patternsBeside("UMa").map(({ name }) => name)).toContain(
      "Big Dipper",
    );
  });
});

describe("horizonView's pairs", () => {
  const pairsOf = (things: { pair?: string }[]) =>
    things.flatMap(({ pair }) => (pair ? [pair] : []));
  const pairOf = (view: HorizonView, text: string) =>
    [...view.names, ...view.starNames].find((name) => name.text === text)?.pair;

  it("pairs each star's name with its star", () => {
    expect(rosette.starNames.length).toBeGreaterThan(0);
    expect(pairsOf(rosette.stars).sort()).toEqual(
      pairsOf(rosette.starNames).sort(),
    );
  });

  it("pairs a pattern's name with its own lines, apart from its constellation's", () => {
    const pinwheel = horizonView([210.8, 54.35], "UMa", 35, unmarked, title);
    expect(pairOf(pinwheel, "Big Dipper")).toBe("lines-big-dipper");
    expect(pairsOf(pinwheel.patterns)).toContain("lines-big-dipper");
    expect(pairOf(pinwheel, "Ursa Major")).toBe("lines-ursa-major");
    expect(pinwheel.figure.pair).toBe("lines-ursa-major");
  });

  it("pairs a named star in a pattern with its name, and the pattern's lines with the pattern's name", () => {
    // Capella, in Auriga, facing north toward the California Nebula.
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked, title);
    expect(pairsOf(california.stars)).toContain(pairOf(california, "Capella"));
    expect(pairsOf(california.patterns)).toContain(
      pairOf(california, "Auriga"),
    );
    expect(pairsOf(california.patterns)).not.toContain(
      pairOf(california, "Capella"),
    );
  });

  it("pairs a group's name with the members it draws, only the brightest for the Pleiades", () => {
    const california = horizonView([60.2, 36.4], "Per", 35, unmarked, title);
    expect(pairOf(california, "Pleiades")).toBe("star-pleiades");
    expect(
      california.stars.filter(({ pair }) => pair === "star-pleiades"),
    ).toHaveLength(1);
  });

  it("pairs only lines that are named", () => {
    const names = pairsOf([...rosette.names, ...rosette.starNames]);
    pairsOf([rosette.figure, ...rosette.patterns]).forEach((pair) =>
      expect(names).toContain(pair),
    );
  });

  it("draws no empty path when every pattern in view is named", () => {
    expect(rosette.patterns.every(({ pair }) => pair)).toBe(true);
    expect(rosette.patterns.every(({ d }) => d)).toBe(true);
  });
});
