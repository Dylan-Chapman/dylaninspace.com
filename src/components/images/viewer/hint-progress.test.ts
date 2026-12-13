import { describe, expect, it } from "vitest";
import {
  type HintProgress,
  VISITS_SHOWN,
  isHintOver,
  readProgress,
  withDone,
  withVisit,
} from "./hint-progress";

const fresh: HintProgress = { done: [], visits: {} };

describe("readProgress", () => {
  it("starts afresh with nothing stored", () => {
    expect(readProgress(null)).toEqual(fresh);
  });

  it("starts afresh from something that isn't JSON", () => {
    expect(readProgress("not json")).toEqual(fresh);
  });

  it("keeps the actions and visits it can read, and drops the rest", () => {
    expect(
      readProgress(
        JSON.stringify({ done: ["zoom", 3], visits: { trip: 2, "3d": "x" } }),
      ),
    ).toEqual({ done: ["zoom"], visits: { trip: 2 } });
  });

  it("starts afresh from an older list of hints seen", () => {
    expect(readProgress(JSON.stringify(["photograph"]))).toEqual(fresh);
  });
});

describe("isHintOver", () => {
  it("isn't over while an action is left", () => {
    expect(
      isHintOver(withDone(fresh, ["zoom"]), "photograph", ["zoom", "move"]),
    ).toBe(false);
  });

  it("is over once every action is done", () => {
    expect(
      isHintOver(withDone(fresh, ["zoom", "move"]), "photograph", [
        "zoom",
        "move",
      ]),
    ).toBe(true);
  });

  it("is over after it has shown on enough visits, with actions left", () => {
    let progress = fresh;
    for (let visit = 1; visit < VISITS_SHOWN; visit++)
      progress = withVisit(progress, "3d");
    expect(isHintOver(progress, "3d", ["choose"])).toBe(false);
    expect(isHintOver(withVisit(progress, "3d"), "3d", ["choose"])).toBe(true);
  });

  it("counts an action done in another view, such as traveling on the trip", () => {
    expect(
      isHintOver(withDone(fresh, ["travel", "choose"]), "trip", [
        "travel",
        "choose",
      ]),
    ).toBe(true);
  });
});

describe("withDone", () => {
  it("lists each action once", () => {
    expect(withDone(withDone(fresh, ["zoom"]), ["zoom", "move"]).done).toEqual([
      "zoom",
      "move",
    ]);
  });
});
