import { describe, expect, it } from "vitest";
import { earthPause } from "./earth-pause";

describe("earthPause", () => {
  it("stops travel in from the ground at Earth", () => {
    const pause = earthPause(1);
    expect(pause.limit(-0.1, 0.2, 0)).toBe(0);
    expect(pause.limit(0, 0.3, 100)).toBe(0);
  });

  it("lets travel go on half a second after the view is nearly at Earth", () => {
    const pause = earthPause(1);
    pause.limit(-0.1, 0.2, 0);
    pause.shown(-0.05, 200);
    pause.shown(-0.001, 300);
    expect(pause.limit(0, 0.2, 700)).toBe(0);
    expect(pause.limit(0, 0.2, 800)).toBe(0.2);
    expect(pause.limit(0.2, 0.4, 900)).toBe(0.4);
  });

  it("holds one long scroll back from the stars for longer, then lets it go on to the ground", () => {
    const pause = earthPause(1);
    expect(pause.limit(0.1, -0.2, 0)).toBe(0);
    pause.shown(0.001, 100);
    for (let now = 200; now < 1300; now += 100)
      expect(pause.limit(0, -0.2, now)).toBe(0);
    expect(pause.limit(0, -0.2, 1300)).toBe(-0.2);
  });

  it("lets a new scroll out go on to the ground after half a second", () => {
    const pause = earthPause(1);
    pause.limit(0.1, -0.2, 0);
    pause.shown(0.001, 100);
    expect(pause.limit(0, -0.2, 390)).toBe(0);
    expect(pause.limit(0, -0.2, 600)).toBe(-0.2);
    expect(pause.limit(-0.2, -0.3, 650)).toBe(-0.3);
  });

  it("only pauses a glide to the ground", () => {
    const pause = earthPause(1);
    pause.limit(0.1, 0, 0, true);
    pause.shown(0.001, 100);
    for (let now = 116; now < 600; now += 16)
      expect(pause.limit(0, -0.01, now, true)).toBe(0);
    expect(pause.limit(0, -0.01, 610, true)).toBe(-0.01);
  });

  it("lets the reader head back to the stars while holding", () => {
    const pause = earthPause(1);
    pause.limit(0.1, -0.2, 0);
    expect(pause.limit(0, 0.05, 100)).toBe(0.05);
  });

  it("holds travel that comes to rest exactly at Earth", () => {
    const pause = earthPause(1);
    expect(pause.limit(-0.1, 0, 0)).toBe(0);
    expect(pause.limit(0, 0.2, 100)).toBe(0);
  });

  it("holds until the view shows Earth, however long that takes", () => {
    const pause = earthPause(1);
    pause.limit(-0.1, 0.2, 0);
    expect(pause.limit(0, 0.2, 5000)).toBe(0);
  });

  it("lets the reader travel back onto the trip while holding", () => {
    const pause = earthPause(1);
    pause.limit(-0.1, 0.2, 0);
    expect(pause.limit(0, -0.05, 100)).toBe(-0.05);
  });

  it("doesn't hold travel that starts at Earth or past it", () => {
    const pause = earthPause(1);
    expect(pause.limit(0, 0.2, 0)).toBe(0.2);
    expect(pause.limit(0.2, 0.1, 0)).toBe(0.1);
  });

  it("lets travel straight to a chosen place through", () => {
    const pause = earthPause(1);
    pause.limit(-0.1, 0.2, 0);
    pause.end();
    expect(pause.limit(0, 0.2, 100)).toBe(0.2);
  });
});
