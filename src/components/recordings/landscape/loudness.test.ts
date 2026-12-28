import { describe, expect, it } from "vitest";
import { loudestAtColumns, loudestByRow, type Loudness } from "./loudness";

const COLUMNS_PER_SECOND = 50;

/** A silent recording of one frequency with a single short sound in it. */
function withSoundAt(column: number, seconds = 120): Loudness {
  const columns = seconds * COLUMNS_PER_SECOND;
  const values = new Uint8Array(columns);
  values[column] = 200;
  return { columns, rows: 1, columnsPerSecond: COLUMNS_PER_SECOND, values };
}

describe("the loudest sound around each column", () => {
  it.each([0.05, 0.1, 0.4, 0.8])(
    "keeps a sound of a fiftieth of a second at its full height, with columns %s s apart",
    (step) => {
      for (let column = 3000; column < 3050; column++) {
        const { values } = loudestAtColumns(withSoundAt(column), step);
        expect(Math.max(...values)).toBe(200);
      }
    },
  );

  it("puts a sound in the column nearest to it", () => {
    const { values } = loudestAtColumns(withSoundAt(500), 0.4);
    expect(values.indexOf(200)).toBe(25);
  });

  it("keeps frequencies apart", () => {
    const loudness = {
      columns: 2,
      rows: 2,
      columnsPerSecond: 1,
      values: Uint8Array.from([10, 0, 0, 90]),
    };
    const { columns, values } = loudestAtColumns(loudness, 1);
    expect(Math.max(...values.slice(0, columns))).toBe(10);
    expect(Math.max(...values.slice(columns))).toBe(90);
  });

  it("fits two minutes in the smallest image every phone can draw with", () => {
    expect(loudestAtColumns(withSoundAt(0), 0.1).columns).toBeLessThan(2048);
  });
});

it("finds the loudest each row of frequencies gets", () => {
  const values = Uint8Array.from([10, 30, 20, 0, 0, 90]);
  const loudness = { columns: 3, rows: 2, columnsPerSecond: 1, values };
  expect([...loudestByRow(loudness)]).toEqual([30, 90]);
});
