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
    // Regulus high in the south: over the top of the chart.
    const found = howToFind([160, 40], 35);
    expect(found?.from.name).toBe("Regulus");
    expect(found?.text).toMatch(/^About .* at arm’s length below Regulus$/);
    // Just south of overhead, so the chart faces south, with Cassiopeia in
    // the north, over the top of it.
    expect(howToFind([10, 32], 35)?.text).toMatch(
      /^About .* at arm’s length below Cassiopeia’s W$/,
    );
  });

  it("has an answer or none, without failing, everywhere in the northern sky", () => {
    for (let ra = 0; ra < 360; ra += 2) {
      for (let dec = -50; dec <= 90; dec += 2) {
        expect(() => howToFind([ra, dec], 35)).not.toThrow();
      }
    }
  });

  it("finds a point from the patterns people know, too", () => {
    expect(howToFind([56.6, 25], 35)?.text).toBe("Just beside the Pleiades");
    // The Pinwheel Galaxy.
    expect(howToFind([210.8, 54.35], 35)?.from.name).toBe(
      "the end of the Big Dipper’s handle",
    );
    expect(howToFind([84, -4], 35)?.from.name).toBe("Orion’s Belt");
    expect(howToFind([16, 58], 35)?.from.name).toBe("Cassiopeia’s W");
  });

  it("never starts from a star too low in the south to see", () => {
    // Canopus never rises more than a few degrees at latitude 35.
    expect(howToFind([96, -48], 35)?.from.name).not.toBe("Canopus");
  });

  it("has no answer far from every named star", () => {
    expect(howToFind([330, -75], 35)).toBeUndefined();
  });
});
