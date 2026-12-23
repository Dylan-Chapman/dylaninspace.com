import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { hintMemory } from "./hint-memory";
import { VISITS_SHOWN } from "./hint-progress";

const ACTIONS = ["turn", "slide"];

beforeEach(() => {
  const stored = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("counts a visit on which the reader only repeats what they've done before", () => {
  for (let visit = 1; visit <= VISITS_SHOWN; visit++) {
    const memory = hintMemory();
    expect(memory.isOver("landscape", ACTIONS)).toBe(false);
    memory.used("landscape", ["turn"]);
  }
  expect(hintMemory().isOver("landscape", ACTIONS)).toBe(true);
});

it("counts a visit once, however often the reader repeats an action", () => {
  const memory = hintMemory();
  for (let turn = 0; turn < VISITS_SHOWN; turn++)
    memory.used("landscape", ["turn"]);
  expect(hintMemory().isOver("landscape", ACTIONS)).toBe(false);
});

it("remembers an action first done later in a visit", () => {
  const memory = hintMemory();
  memory.used("landscape", ["turn"]);
  memory.used("landscape", ["slide"]);
  expect(hintMemory().isDone("slide")).toBe(true);
});
