import { describe, expect, it } from "vitest";
import { planetPage, planetsSentence } from "./planets";

const say = (details: Omit<Parameters<typeof planetsSentence>[0], "gaia">) =>
  planetsSentence({ gaia: "1", ...details });

describe("a star's planets", () => {
  it("are named, with how long one takes to circle and how massive it is", () => {
    expect(
      say({
        planets: [
          { name: "HD 46375 b", period: 3.02, mass: 71.8, atLeast: true },
        ],
      }),
    ).toBe(
      "It has a known planet, HD 46375 b, which orbits it about every three days and is at least 72 times as massive as Earth.",
    );
    expect(
      say({ planets: [{ name: "KELT-7 b", period: 2.73, mass: 442 }] }),
    ).toBe(
      "It has a known planet, KELT-7 b, which orbits it about every 2.7 days and is about 1.4 times as massive as Jupiter.",
    );
  });

  it("are said to dim the star when Gaia saw them do it", () => {
    const planets = [{ name: "KELT-7 b", period: 2.73, mass: 442 }];
    expect(say({ planets, variable: "EP" })).toBe(
      "It has a known planet, KELT-7 b, which is about 1.4 times as massive as Jupiter and dims the star slightly as it passes in front of it about every 2.7 days.",
    );
  });

  it("are said to circle in hours when that's less than a day", () => {
    const orbit = (period: number) =>
      say({ planets: [{ name: "A b", period }] })?.match(/every (.+)\./)?.[1];
    expect(orbit(0.45)).toBe("11 hours");
    expect(orbit(0.9)).toBe("22 hours");
    expect(orbit(1.02)).toBe("day");
    expect(orbit(1.4)).toBe("1.4 days");
    expect(orbit(12.4)).toBe("12 days");
  });

  it("are only counted when there are several, or little is known", () => {
    expect(say({ planets: [{ name: "A b" }] })).toBe(
      "It has a known planet, A b.",
    );
    expect(say({ planets: [{ name: "A b" }, { name: "A c" }] })).toBe(
      "It has two known planets.",
    );
  });

  it("are only possible when nothing has confirmed them", () => {
    expect(say({ possiblePlanets: { dips: 1 } })).toBe(
      "It may have a planet: its light dips slightly at regular intervals, as if something were passing in front of it.",
    );
    expect(say({ possiblePlanets: { dips: 2 } })).toContain(
      "It may have two planets",
    );
    expect(say({ possiblePlanets: { wobble: 6.1 } })).toBe(
      "It may have a planet: Gaia saw it wobble slightly, as if something about six times as massive as Jupiter were circling it.",
    );
  });

  it("aren't mentioned for other stars", () => {
    expect(say({})).toBeUndefined();
  });
});

it("links a known planet to its own page in the archive", () => {
  expect(planetPage("KELT-7 b")).toMatch(/\/overview\/KELT-7%20b$/);
  expect(planetPage()).not.toContain("overview");
});
