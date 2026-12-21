import { describe, expect, it } from "vitest";
import { howToFind } from "@/utils/sky/finding";

describe("howToFind", () => {
  it("finds the Rosette from Betelgeuse", () => {
    expect(howToFind([98, 5], 35)?.text).toBe(
      "About a fist at arm’s length to the left of Betelgeuse",
    );
  });

  it("says which way from the star the point is, as it looks facing it", () => {
    // Ten degrees north of Sirius, which is up facing south.
    expect(howToFind([101.287, -6.716], 35)?.text).toBe(
      "About a fist at arm’s length above Sirius",
    );
    // Twenty degrees north of Polaris's neighbor Capella, facing north:
    // north is toward Polaris, down from Capella's place high in the north.
    expect(howToFind([79.172, 66], 35)?.from.name).toBe("Capella");
  });

  it("says a point next to a star is just beside it", () => {
    expect(howToFind([101.5, -16], 35)?.text).toBe("Just beside Sirius");
  });

  it("says which way as the finder chart faces, even when the star is behind the viewer", () => {
    // Nearly overhead, a little to the north, so the chart faces north, with
    // Arcturus high in the south: over the top of the chart.
    expect(howToFind([220, 37], 35)?.text).toBe(
      "About two fists at arm’s length below Arcturus",
    );
  });

  // About 2 seconds on its own, but it can run several times longer while
  // the machine is busy, as during a full build.
  it(
    "has an answer or none, without failing, everywhere in the northern sky",
    {
      timeout: 30_000,
    },
    () => {
      for (let ra = 0; ra < 360; ra += 2) {
        for (let dec = -50; dec <= 90; dec += 2) {
          expect(() => howToFind([ra, dec], 35)).not.toThrow();
        }
      }
    },
  );

  it("finds a point from a star in a pattern, saying where it is in the pattern", () => {
    // The Veil Nebula.
    expect(howToFind([312.75, 30.7], 35)?.text).toBe(
      "About half a fist at arm’s length below Aljanah, at one end of the Northern Cross’s arms",
    );
    // The Jellyfish Nebula.
    expect(howToFind([94.25, 22.5], 35)?.text).toBe(
      "Just beside Tejat, at Gemini’s feet",
    );
    // The Elephant's Trunk Nebula.
    expect(howToFind([324.7, 57.5], 35)?.from.name).toBe(
      "Alderamin, in Cepheus",
    );
  });

  it("finds a point from a group of stars people know as one", () => {
    expect(howToFind([56.6, 25], 35)?.text).toBe("Just beside the Pleiades");
    // The Orion Nebula, nearer Rigel but found from the Belt above it.
    expect(howToFind([83.82, -5.39], 35)?.from.name).toBe("Orion’s Belt");
  });

  it("starts from a brighter star a little farther away over a fainter one nearer", () => {
    // Lower's Nebula, about 6° from Alhena and 9° from Betelgeuse.
    expect(howToFind([92.9, 15.5], 35)?.from.name).toBe("Betelgeuse");
  });

  it("never starts from a star too low in the south to see", () => {
    // Canopus never rises more than a few degrees at latitude 35.
    expect(howToFind([96, -48], 35)?.from.name).not.toBe("Canopus");
  });

  it("has no answer far from every named star", () => {
    expect(howToFind([330, -75], 35)).toBeUndefined();
  });
});
