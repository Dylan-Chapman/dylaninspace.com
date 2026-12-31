import { describe, expect, it } from "vitest";
import { dampingNote, decibelsDown, patchPastEnd, type Patch } from "./damping";
import { heightOfFrequency } from "./frequency-scale";

const SECONDS = 46;
const highway: Patch = {
  from: 0,
  to: SECONDS,
  low: 50,
  high: 1100,
  decibels: 8,
  fade: 0.5,
};
const truck: Patch = {
  from: 30,
  to: 40,
  low: 100,
  high: 300,
  decibels: 6,
  fade: 1,
};
const downAt = (patches: Patch[], time: number, hertz: number) =>
  decibelsDown(patches, SECONDS)(time, heightOfFrequency(hertz));

describe("a patch", () => {
  it("turns its middle down all the way, and nothing outside it", () => {
    expect(downAt([truck], 35, 190)).toBeCloseTo(6, 1);
    expect(downAt([truck], 29, 190)).toBe(0);
    expect(downAt([truck], 35, 400)).toBe(0);
  });

  it("fades toward its edges", () => {
    const [near, nearer, middle] = [30.5, 32, 35].map((time) =>
      downAt([truck], time, 190),
    );
    expect(near).toBeGreaterThan(0);
    expect(nearer).toBeGreaterThan(near);
    expect(middle).toBeGreaterThan(nearer);
  });

  it("doesn't fade at the recording's start or end, or at the lowest frequencies", () => {
    expect(downAt([highway], 0, 200)).toBe(8);
    expect(downAt([highway], SECONDS, 200)).toBe(8);
    expect(downAt([highway], 20, 20)).toBe(8);
  });

  it("reaches the end when its rounded time falls just short of it", () => {
    const down = decibelsDown([highway], SECONDS + 0.04);
    expect(down(SECONDS + 0.04, 0.05)).toBe(8);
  });
});

it("adds up patches that overlap, but never past 12 decibels", () => {
  const gentle = { ...highway, decibels: 3 };
  expect(downAt([gentle, truck], 35, 190)).toBeCloseTo(9, 1);
  expect(downAt([highway, truck], 35, 190)).toBe(12);
});

it("says what was turned down, how far and where", () => {
  const noteOn = (...patches: Patch[]) =>
    dampingNote({ sound: "Distant highway", patches }, SECONDS);
  expect([
    noteOn(highway),
    noteOn(truck),
    noteOn(highway, truck),
    noteOn({ ...highway, low: 2000, high: 16_000 }),
    noteOn({ ...highway, high: 16_000 }),
    noteOn({ ...highway, high: 100 }, { ...highway, low: 5000, high: 6000 }),
    noteOn(
      { ...truck, low: 300, high: 400 },
      truck,
      { ...truck, low: 1000, high: 2000 },
      { ...truck, low: 9000, high: 16_000 },
    ),
  ]).toMatchInlineSnapshot(`
    [
      "Distant highway turned down by up to 8 dB, below 1.1 kHz",
      "Distant highway turned down by up to 6 dB, from 100 Hz to 300 Hz",
      "Distant highway turned down by up to 12 dB, below 1.1 kHz",
      "Distant highway turned down by up to 8 dB, above 2.0 kHz",
      "Distant highway turned down by up to 8 dB, at all frequencies",
      "Distant highway turned down by up to 8 dB, below 100 Hz and from 5.0 kHz to 6.0 kHz",
      "Distant highway turned down by up to 6 dB, from 100 Hz to 400 Hz, from 1.0 kHz to 2.0 kHz, and above 9.0 kHz",
    ]
  `);
});

it("finds a patch that starts once the recording is over", () => {
  expect(patchPastEnd([highway, truck], SECONDS)).toBeUndefined();
  expect(patchPastEnd([highway, truck], 30)).toBe(truck);
});

it("counts only the part of a patch that's in the recording", () => {
  const lateFade = { ...highway, from: 40, to: 80, fade: 1 };
  expect(
    dampingNote({ sound: "Truck", patches: [lateFade] }, SECONDS),
  ).toContain("up to 1.5 dB");
});
