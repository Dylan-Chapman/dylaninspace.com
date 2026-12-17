import { describe, expect, it } from "vitest";
import { overlaps } from "@/utils/boxes";
import {
  PANEL,
  boundsOf,
  boxOf,
  circleBox,
  linesCross,
  type Point,
} from "@/utils/sky/chart";
import { CLOSE_UP_NAME_SIZE } from "@/utils/sky/close-up-names";
import { COMPASS_SIZE, closeUp, faintestFor } from "@/utils/sky/finder-chart";
import { howToFind } from "@/utils/sky/finding";
import { horizonView } from "@/utils/sky/horizon-view";
import { landmarks } from "@/utils/sky/landmarks";
import { northUp, rosette } from "@/utils/sky/test-helpers";

/** The points an SVG path passes through. */
const points = (path: string) =>
  [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]): Point => [
    Number(x),
    Number(y),
  ]);

const bounds = (path: string) => boundsOf(points(path));

/** The lines an SVG path draws, one for each move. */
const linesOf = (path: string) =>
  path
    .split("M")
    .filter(Boolean)
    .map((line) => points(`M${line}`));

describe("faintestFor", () => {
  it("shows fainter stars the less sky a panel spans", () => {
    expect(faintestFor(30)).toBeCloseTo(5.78, 2);
    expect(faintestFor(60)).toBeCloseTo(5.33, 2);
  });

  it("goes no fainter than the catalog of bright stars", () => {
    expect(faintestFor(10)).toBe(6.5);
    expect(faintestFor(2)).toBe(6.5);
  });
});

const california = closeUp(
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
  "Per",
  35,
  howToFind([59.91, 36.49], 35)?.from,
);

describe("closeUp", () => {
  const panel = closeUp(rosette, 4585, 3475, "Mon", 35);

  it("spans four times the photograph's longer side, and at least 8°", () => {
    // 3.2° by 2.4°.
    const wide = closeUp(northUp(98, 5, 0.0008), 4000, 3000, "Mon", 35);
    expect(wide.span).toBeCloseTo(12.8, 0);
    // The Rosette is 1.6° by 1.2°.
    expect(panel.span).toBe(8);
  });

  it("centers the photograph's frame in the panel", () => {
    const { left, right, top, bottom } = bounds(panel.frame);
    expect((left + right) / 2).toBeCloseTo(PANEL / 2, 0);
    expect((top + bottom) / 2).toBeCloseTo(PANEL / 2, 0);
  });

  it("is a square area of the horizon view around the photograph", () => {
    const [x, y] = horizonView(
      [98, 5],
      "Mon",
      35,
      panel,
      "The Rosette Nebula",
    ).target;
    expect(panel.area.x + panel.area.size / 2).toBeCloseTo(x, 1);
    expect(panel.area.y + panel.area.size / 2).toBeCloseTo(y, 1);
  });

  it("outlines the photograph in the horizon view, in the middle of the close-up's area", () => {
    const { left, right, top, bottom } = bounds(panel.frameInView);
    const { x, y, size } = panel.area;
    expect((left + right) / 2).toBeCloseTo(x + size / 2, 0);
    expect((top + bottom) / 2).toBeCloseTo(y + size / 2, 0);
  });

  it("draws the frame in the horizon view to the close-up's scale, when it's big enough to see", () => {
    const wide = closeUp(northUp(98, 5, 0.003), 1000, 1000, "Mon", 35);
    const inView = bounds(wide.frameInView);
    const inCloseUp = bounds(wide.frame);
    expect(((inView.right - inView.left) * PANEL) / wide.area.size).toBeCloseTo(
      inCloseUp.right - inCloseUp.left,
      0,
    );
  });

  it("draws a small photograph's frame in the horizon view at least 1.5 units wide", () => {
    const small = closeUp(northUp(98, 5, 0.0003), 1000, 1000, "Mon", 35);
    const { left, right, top, bottom } = bounds(small.frameInView);
    expect(Math.max(right - left, bottom - top)).toBeCloseTo(1.5, 1);
  });

  it("puts north up and east to the left facing south", () => {
    // The outline starts at the photograph's top-left corner, which is its
    // north-east corner when north is up.
    const frame = closeUp(northUp(98, 5, 0.002), 1000, 1000, "Mon", 35).frame;
    const [first] = points(frame);
    const { left, top } = bounds(frame);
    expect(first[0]).toBeCloseTo(left, 0);
    expect(first[1]).toBeCloseTo(top, 0);
  });

  it("puts south up and east to the right facing north", () => {
    // Bode's Galaxy, north of overhead.
    const frame = closeUp(
      northUp(148.9, 69.1, 0.002),
      1000,
      1000,
      "UMa",
      35,
    ).frame;
    const [first] = points(frame);
    const { right, bottom } = bounds(frame);
    expect(first[0]).toBeCloseTo(right, 0);
    expect(first[1]).toBeCloseTo(bottom, 0);
  });

  it("shows the fainter stars around the photograph", () => {
    expect(panel.stars.length).toBeGreaterThan(20);
  });

  it("names a bright star people know when one's in the panel", () => {
    expect(panel.names).toEqual([]);
    // Just beside Betelgeuse.
    const nearby = closeUp(northUp(90, 8, 0.001), 1000, 1000, "Ori", 35);
    expect(nearby.names.map(({ text }) => text)).toEqual(["Betelgeuse"]);
    expect(nearby.names[0].pair).toBe("star-betelgeuse");
    expect(nearby.stars.filter(({ pair }) => pair)).toEqual([
      expect.objectContaining({ pair: "star-betelgeuse" }),
    ]);
    const name = boxOf(nearby.names[0], CLOSE_UP_NAME_SIZE);
    const { left, right, top, bottom } = bounds(nearby.frame);
    expect(overlaps(name, { left, right, top, bottom })).toBe(false);
  });

  it("names the brighter stars in the panel, and not only the brightest", () => {
    const pinwheel = closeUp(
      northUp(210.8, 54.35, 0.0008),
      4000,
      3000,
      "UMa",
      35,
    );
    expect(pinwheel.names.map(({ text }) => text)).toContain("Alkaid");
  });

  it("keeps star names off the constellation's lines when another side has room", () => {
    const atik = california.names.find(({ text }) => text === "Atik")!;
    expect(
      linesCross(linesOf(california.figure), boxOf(atik, CLOSE_UP_NAME_SIZE)),
    ).toBe(false);
  });

  it("keeps names off the stars when there's room", () => {
    for (const name of california.names) {
      const box = boxOf(name, CLOSE_UP_NAME_SIZE);
      expect(
        california.stars.some((star) => overlaps(box, circleBox(star))),
      ).toBe(false);
    }
  });

  it("leaves out a star too low in the south to see", () => {
    const canopus = closeUp(northUp(96, -52.7, 0.001), 1000, 1000, "Car", 35);
    expect(canopus.names).toEqual([]);
  });

  it("rings the frame only when it's too small to see", () => {
    expect(panel.ring).toBeUndefined();
    const tiny = closeUp(northUp(98, 5, 0.00001), 1000, 1000, "Mon", 35);
    expect(tiny.ring).toEqual(expect.objectContaining({ r: 3 }));
  });
});

const landmark = (name: string) =>
  landmarks.find((landmark) => landmark.name === name);

describe("closeUp's landmark", () => {
  it("stretches to take in a landmark near enough, moving the photograph off the middle", () => {
    // The Pinwheel Galaxy, about 5.6° from the end of the Big Dipper's handle.
    const solve = northUp(210.8, 54.35, 0.0004);
    const alone = closeUp(solve, 4000, 3000, "UMa", 35);
    const reaching = closeUp(
      solve,
      4000,
      3000,
      "UMa",
      35,
      landmark("Alkaid, at the end of the Big Dipper’s handle"),
    );
    expect(alone.names.map(({ text }) => text)).not.toContain("Alkaid");
    expect(reaching.names[0].text).toBe("Alkaid");
    expect(reaching.span).toBeGreaterThan(alone.span);
    expect(reaching.span).toBeLessThan(10);
    const { left, right, top, bottom } = bounds(reaching.frame);
    const offMiddle = Math.hypot(
      (left + right) / 2 - PANEL / 2,
      (top + bottom) / 2 - PANEL / 2,
    );
    expect(offMiddle).toBeGreaterThan(5);
    expect(reaching.names[0].text).toBe("Alkaid");
  });

  it("names the landmark as a chart would, in place of its star's own name", () => {
    // The California Nebula, about 12.6° from the Pleiades.
    const panel = closeUp(
      northUp(60.2, 36.4, 0.0006),
      4000,
      3000,
      "Per",
      35,
      landmark("the Pleiades"),
    );
    const names = panel.names.map(({ text }) => text);
    expect(names[0]).toBe("Pleiades");
    expect(names).not.toContain("Alcyone");
    expect(names).not.toContain("Atlas");
  });

  it("pairs a group's name with each of its members, so they're highlighted together", () => {
    const panel = closeUp(
      northUp(60.2, 36.4, 0.0006),
      4000,
      3000,
      "Per",
      35,
      landmark("the Pleiades"),
    );
    expect(panel.names[0].pair).toBe("star-pleiades");
    expect(
      panel.stars.filter(({ pair }) => pair === "star-pleiades"),
    ).toHaveLength(6);
  });

  it("names a star on the photograph, letting its name cross the frame", () => {
    // The California Nebula's own plate solve, with Menkib just inside the
    // frame's edge.
    const solve = {
      CRPIX1: 1000.4543,
      CRPIX2: 752.15071,
      CRVAL1: 59.906549230218275,
      CRVAL2: 36.494861141337076,
      CD1_1: 0.001064544915,
      CD1_2: 0.0004656347252,
      CD2_1: -0.0004656080301,
      CD2_2: 0.001064487931,
    };
    const panel = closeUp(
      solve,
      2000,
      1504,
      "Per",
      35,
      landmark("the Pleiades"),
    );
    expect(panel.names.map(({ text }) => text)).toContain("Menkib");
  });

  it("points toward a landmark too far to take in", () => {
    // The Heart Nebula, facing north, with Polaris about 28° toward the
    // horizon.
    const panel = closeUp(
      northUp(38.2, 61.45, 0.0006),
      4000,
      3000,
      "Cas",
      35,
      landmark("Polaris"),
    );
    expect(panel.span).toBeLessThan(10);
    expect(panel.names[0].text).toBe("Polaris ↓");
    expect(panel.names[0].y).toBeGreaterThan(PANEL / 2);
    expect(panel.names.map(({ text }) => text)).not.toContain("Polaris");
    expect(panel.names[0].pair).toBeUndefined();
  });
});

describe("closeUp's landmark, wherever it is", () => {
  it("points toward a landmark behind the viewer", () => {
    // Caph is in the north, behind someone facing south toward a
    // photograph in Andromeda.
    const panel = closeUp(
      northUp(0, 30, 0.0005),
      1000,
      1000,
      "And",
      35,
      landmark("Caph, at one end of Cassiopeia’s W"),
    );
    expect(panel.names[0].text).toMatch(/^Caph [↑↗↖]$/);
  });

  it("names a landmark on the photograph, even across its frame", () => {
    const panel = closeUp(
      northUp(80, 46, 0.002),
      1000,
      1000,
      "Aur",
      35,
      landmark("Capella"),
    );
    expect(panel.names[0].text).toBe("Capella");
  });
});

describe("closeUp's compass and photograph", () => {
  it("puts the compass in a corner of the panel, clear of the frame", () => {
    for (const [solve, width, height, constellation] of [
      [rosette, 4585, 3475, "Mon"],
      [northUp(210.8, 54.35, 0.0004), 4000, 3000, "UMa"],
      [northUp(98, 5, 0.001), 1000, 1000, "Mon"],
    ] as const) {
      const { compass, frame } = closeUp(
        solve,
        width,
        height,
        constellation,
        35,
      );
      const square = {
        left: compass[0],
        right: compass[0] + COMPASS_SIZE,
        top: compass[1],
        bottom: compass[1] + COMPASS_SIZE,
      };
      expect(overlaps(square, bounds(frame))).toBe(false);
      expect([0, PANEL - COMPASS_SIZE]).toContain(compass[0]);
      expect([0, PANEL - COMPASS_SIZE]).toContain(compass[1]);
    }
  });

  it("lays the photograph over its frame, corner on corner", () => {
    const { frame, photo } = closeUp(rosette, 4585, 3475, "Mon", 35);
    const [a, b, c, d, e, f] = photo
      .slice("matrix(".length, -1)
      .split(" ")
      .map(Number);
    const corners = [
      [0, 0],
      [4585, 0],
      [4585, 3475],
      [0, 3475],
    ].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
    // The frame's outline starts at each corner after every eight points.
    const outline = points(frame);
    corners.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(outline[i * 8][0], 0);
      expect(y).toBeCloseTo(outline[i * 8][1], 0);
    });
  });

  it("measures how big the photograph is drawn", () => {
    const { frame, photoSize } = closeUp(rosette, 4585, 3475, "Mon", 35);
    const { left, right, top, bottom } = bounds(frame);
    expect(photoSize).toBeCloseTo(Math.max(right - left, bottom - top), 1);
  });
});

describe("closeUp's way up", () => {
  // How a step of one pixel right and one down in a north-up photograph moves
  // across the panel.
  const steps = (dec: number) => {
    const { photo } = closeUp(northUp(98, dec, 0.001), 1000, 1000, "Mon", 35);
    const [a, , , d] = photo.slice("matrix(".length, -1).split(" ").map(Number);
    return [a, d];
  };

  it("keeps a north-up photograph upright facing south", () => {
    const [right, down] = steps(5);
    expect(right).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(0);
  });

  it("turns a north-up photograph halfway round facing north", () => {
    const [right, down] = steps(69);
    expect(right).toBeLessThan(0);
    expect(down).toBeLessThan(0);
  });
});
