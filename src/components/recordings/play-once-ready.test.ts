import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LONGEST_WAIT_MS, playOnceReady } from "./play-once-ready";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const SECONDS = 60;

/** A stand-in for the browser's player, which reports playing a moment later, as browsers do. */
class Player extends EventTarget {
  paused = true;
  ended = false;
  duration = SECONDS;
  currentTime = 0;
  play = vi.fn(async () => {
    this.paused = false;
    queueMicrotask(() => this.dispatchEvent(new Event("play")));
  });
  pause = () => {
    this.paused = true;
  };
}

function opened({ at = 0 } = {}) {
  const player = new Player();
  player.currentTime = at;
  let landscapeDrawn = () => {};
  const ready = new Promise<void>((drawn) => (landscapeDrawn = drawn));
  const audio = player as unknown as HTMLAudioElement;
  const callOff = playOnceReady(audio, SECONDS, ready);
  return { player, landscapeDrawn, callOff };
}
const aMoment = () => vi.advanceTimersByTimeAsync(10);

it("starts within the tap, so Safari lets it play later, but is silent until the landscape is drawn", async () => {
  const { player, landscapeDrawn } = opened();
  expect(player.play).toHaveBeenCalledOnce();
  await aMoment();
  expect(player.paused).toBe(true);
  landscapeDrawn();
  await aMoment();
  expect(player.paused).toBe(false);
});

it("plays without the landscape when that takes too long", async () => {
  const { player } = opened();
  await vi.advanceTimersByTimeAsync(LONGEST_WAIT_MS - 1);
  expect(player.paused).toBe(true);
  await vi.advanceTimersByTimeAsync(1);
  expect(player.paused).toBe(false);
});

it("stays silent if the viewer closes first", async () => {
  const { player, landscapeDrawn, callOff } = opened();
  callOff();
  landscapeDrawn();
  await vi.advanceTimersByTimeAsync(LONGEST_WAIT_MS);
  expect(player.paused).toBe(true);
});

it("says whether it was still waiting when it's called off", async () => {
  expect(opened().callOff()).toBe(true);
  const { landscapeDrawn, callOff } = opened();
  landscapeDrawn();
  await aMoment();
  expect(callOff()).toBe(false);
});

it("leaves it paused for a reader who plays and pauses it while it waits", async () => {
  const { player, landscapeDrawn } = opened();
  await aMoment();
  void player.play();
  await aMoment();
  player.pause();
  landscapeDrawn();
  await vi.advanceTimersByTimeAsync(LONGEST_WAIT_MS);
  expect(player.paused).toBe(true);
});

it("starts over a recording that was at its end", () => {
  expect(opened({ at: SECONDS }).player.currentTime).toBe(0);
});
