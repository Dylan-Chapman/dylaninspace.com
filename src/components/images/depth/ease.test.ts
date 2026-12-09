import { describe, expect, it } from "vitest";
import { easedToward } from "./ease";

// Steps from 0 to 1 a frame at a time, as the view does.
function steps(near: number) {
  const moves: number[] = [];
  let shown = 0;
  for (let frame = 0; frame < 1000 && shown !== 1; frame++) {
    const next = easedToward(shown, 1, 16, 400, near);
    moves.push(next - shown);
    shown = next;
  }
  return { moves, shown };
}

describe("easing toward where the reader wants to be", () => {
  it("closes the same share of the gap each frame while far away", () => {
    const first = easedToward(0, 1, 16, 400, 0.01);
    expect(easedToward(first, 1, 16, 400, 0.01) - first).toBeCloseTo(
      first * (1 - first),
      9,
    );
  });

  it("goes the other way just as well", () => {
    expect(easedToward(1, 0, 16, 400, 0.01)).toBeCloseTo(
      1 - easedToward(0, 1, 16, 400, 0.01),
      9,
    );
  });

  it("arrives exactly, in a few seconds", () => {
    const { moves, shown } = steps(0.01);
    expect(shown).toBe(1);
    expect(moves.length).toBeLessThan(200);
  });

  it("never moves further in a frame than in the frame before, so it never jumps", () => {
    const { moves } = steps(0.01);
    for (let i = 1; i < moves.length; i++) {
      expect(moves[i]).toBeLessThanOrEqual(moves[i - 1] * (1 + 1e-9));
    }
  });

  it("arrives at once when no time is given to ease over", () => {
    expect(easedToward(0, 1, Infinity, 400, 0.01)).toBe(1);
  });

  it("stays put once it has arrived", () => {
    expect(easedToward(1, 1, 16, 400, 0.01)).toBe(1);
  });
});
