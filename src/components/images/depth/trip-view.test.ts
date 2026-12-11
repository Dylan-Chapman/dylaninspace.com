import { describe, expect, it } from "vitest";
import { HORIZON } from "@/utils/sky/horizon-view";
import { canArrive, tripView, type TripSetting } from "./trip-view";

// Close to the Rosette's: laid on the sky nearly upside down.
const turnedOver = (17.6 / 4585) * 1.16;
const rosette: TripSetting = {
  photo: [
    -turnedOver * 0.98,
    -turnedOver * 0.2,
    turnedOver * 0.2,
    -turnedOver * 0.98,
    100 + 0.5 * turnedOver * (4585 * 0.98 - 3475 * 0.2),
    27 + 0.5 * turnedOver * (4585 * 0.2 + 3475 * 0.98),
  ],
  width: 4585,
  height: 3475,
  top: -205,
  panel: { width: 200, height: 100, horizon: HORIZON },
  fromEarth: 1024 / 4585,
};
const wide = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };

const close = (actual: number[], expected: number[], digits = 3) =>
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i], digits));

describe("tripView", () => {
  it("starts with the first panel across the stage, its bottom edge at the stage's bottom", () => {
    const start = tripView(rosette, { width: 1280, height: 800 })(0);
    close(start.onStage(0, 100), [-640, 400]);
    close(start.onStage(200, 100), [640, 400]);
    expect(start.turn).toBe(0);
  });

  it("starts on a phone with the first panel 70% of the stage's height, cut off at its sides around the photograph", () => {
    const start = tripView(rosette, phone)(0);
    close(start.onStage(100, 100), [0, 422]);
    close(start.onStage(100, 0), [0, 422 - 0.7 * 844]);
    expect(start.onStage(0, 100)[0]).toBeLessThan(-195);
    expect(start.onStage(200, 100)[0]).toBeGreaterThan(195);
  });

  it("keeps the first panel across a phone when the photograph is near its edge", () => {
    const [a, b, c, d, e, f] = rosette.photo;
    const nearLeft: TripSetting = {
      ...rosette,
      photo: [a, b, c, d, e - 90, f],
    };
    const start = tripView(nearLeft, phone)(0);
    close(start.onStage(0, 100), [-195, 422]);
  });

  it("shows more ground on a stage too tall for the sky above", () => {
    const start = tripView({ ...rosette, top: -10 }, phone)(0);
    close(start.onStage(100, -10), [0, -422]);
    expect(start.onStage(100, 100)[1]).toBeLessThan(422);
  });

  it("arrives at the photograph exactly as it is from Earth", () => {
    for (const stage of [wide, phone]) {
      const end = tripView(rosette, stage)(1);
      close(end.photoOnStage, [1, 0, 0, 1, 0, 0], 9);
      expect(end.photoSize).toBeCloseTo(1, 9);
    }
  });

  it("puts the photograph where it puts the sky around it", () => {
    const frame = tripView(rosette, wide)(0.6);
    const [a, b, c, d, e, f] = rosette.photo;
    const [pa, pb, pc, pd, pe, pf] = frame.photoOnStage;
    const pixel = [1000, 3000];
    const fromEarth = [
      (pixel[0] - 4585 / 2) * rosette.fromEarth,
      (pixel[1] - 3475 / 2) * rosette.fromEarth,
    ];
    close(
      [
        pa * fromEarth[0] + pc * fromEarth[1] + pe,
        pb * fromEarth[0] + pd * fromEarth[1] + pf,
      ],
      frame.onStage(
        a * pixel[0] + c * pixel[1] + e,
        b * pixel[0] + d * pixel[1] + f,
      ),
      6,
    );
  });

  it("turns only once the hills are off the stage", () => {
    for (const stage of [wide, phone]) {
      const at = tripView(rosette, stage);
      for (let trip = 0; trip <= 1; trip += 0.01) {
        const frame = at(trip);
        if (frame.turn === 0) continue;
        for (let x = -100; x <= 300; x += 10) {
          const [sx, sy] = frame.onStage(x, HORIZON - 7);
          expect(
            Math.abs(sx) > stage.width / 2 || Math.abs(sy) > stage.height / 2,
          ).toBe(true);
        }
      }
    }
  });

  it("brings the photograph's middle to the stage's middle halfway in", () => {
    const at = tripView(rosette, wide);
    expect(Math.hypot(...at(0).onStage(100, 27))).toBeGreaterThan(1);
    close(at(0.5).onStage(100, 27), [0, 0], 6);
  });

  it("gives the photograph's corners where the sky's transform puts them", () => {
    const frame = tripView(rosette, wide)(0.7);
    const [a, b, c, d, e, f] = rosette.photo;
    close(
      frame.corners[2],
      frame.onStage(a * 4585 + c * 3475 + e, b * 4585 + d * 3475 + f),
      6,
    );
    const end = tripView(rosette, wide)(1);
    close(end.corners[0], [-512, (-3475 / 2) * rosette.fromEarth], 6);
  });

  it("grows steadily, by the same factor for each step of the trip", () => {
    const at = tripView(rosette, wide);
    expect(at(0.5).zoom ** 2).toBeCloseTo(at(1).zoom, 6);
  });
});

describe("canArrive", () => {
  it("can't arrive at a photograph laid onto the sky mirrored", () => {
    expect(canArrive(rosette.photo)).toBe(true);
    expect(canArrive([1, 0, 0, -1, 0, 0])).toBe(false);
  });
});

describe("keeping the landmark in sight", () => {
  // Betelgeuse, up and to the right of the Rosette on the first panel, with
  // the photograph as small on the sky as the Rosette's is and fitted to the
  // stage as the view from Earth fits it.
  const [a, b, c, d] = rosette.photo.map((value) => value / 10);
  const withLandmark = (stage: { width: number; height: number }) => ({
    ...rosette,
    photo: [
      a,
      b,
      c,
      d,
      100 - (a * 4585 + c * 3475) / 2,
      27 - (b * 4585 + d * 3475) / 2,
    ] as TripSetting["photo"],
    landmark: [111, 24] as [number, number],
    fromEarth: Math.min(stage.width / 4585, stage.height / 3475),
  });
  const onTheStage = (
    [x, y]: number[],
    stage: { width: number; height: number },
  ) => Math.abs(x) <= stage.width / 2 && Math.abs(y) <= stage.height / 2;
  const frames = (
    setting: TripSetting,
    stage: { width: number; height: number },
  ) => {
    const at = tripView(setting, stage);
    return Array.from({ length: 201 }, (_, i) => at(i / 200));
  };

  it("keeps the landmark and the photograph on the stage while both fit", () => {
    for (const stage of [wide, phone]) {
      for (const frame of frames(withLandmark(stage), stage)) {
        const landmark = frame.onStage(111, 24);
        const photograph = frame.onStage(100, 27);
        const fitsEasily =
          Math.abs(landmark[0] - photograph[0]) <= stage.width / 2 &&
          Math.abs(landmark[1] - photograph[1]) <= stage.height / 2;
        if (!fitsEasily) continue;
        expect(onTheStage(landmark, stage)).toBe(true);
        expect(onTheStage(photograph, stage)).toBe(true);
      }
    }
  });

  it("leans the view toward the landmark rather than centering the photograph", () => {
    for (const stage of [wide, phone]) {
      const leaning = frames(withLandmark(stage), stage).some(
        (frame) =>
          frame.onStage(100, 27)[0] < -10 &&
          onTheStage(frame.onStage(111, 24), stage),
      );
      expect(leaning).toBe(true);
    }
  });

  it("doesn't turn while the landmark is on the stage", () => {
    for (const stage of [wide, phone]) {
      for (const frame of frames(withLandmark(stage), stage)) {
        if (onTheStage(frame.onStage(111, 24), stage)) {
          expect(frame.turn).toBeCloseTo(0, 9);
        }
      }
    }
  });

  it("turns anyway when the landmark would stay until nearly the end", () => {
    const nextToIt = { ...rosette, landmark: [102, 26] as [number, number] };
    const at = tripView(nextToIt, wide);
    expect(onTheStage(at(0.8).onStage(102, 26), wide)).toBe(true);
    expect(at(0.8).turn).not.toBe(0);
  });

  it("still arrives at the photograph exactly as it is from Earth", () => {
    for (const stage of [wide, phone]) {
      close(
        tripView(withLandmark(stage), stage)(1).photoOnStage,
        [1, 0, 0, 1, 0, 0],
        9,
      );
    }
  });
});
