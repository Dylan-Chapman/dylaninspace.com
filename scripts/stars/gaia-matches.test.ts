import { expect, it } from "vitest";
import { sourceRanges, uniqueMatches } from "./gaia-matches.ts";

it("joins adjacent sky patches without rounding the ends of Gaia numbers", () => {
  const step = 1n << 43n;
  const a = step * 300000n;
  expect(
    sourceRanges(
      [a + step, a, a + 1n, a + 3n * step].map(String),
      "dr3_source_id",
    ),
  ).toBe(
    `dr3_source_id BETWEEN ${a} AND ${a + 2n * step - 1n} OR dr3_source_id BETWEEN ${a + 3n * step} AND ${a + 4n * step - 1n}`,
  );
});

it("rejects splits, mergers and missing or inconsistent reverse matches", async () => {
  const pairs = (rows: string[][]) =>
    rows.map(([dr3_source_id, source_id]) => ({ dr3_source_id, source_id }));
  const forward = pairs([
    ["1", "4"],
    ["1", "5"],
    ["2", "6"],
    ["3", "6"],
    ["7", "8"],
    ["9", "10"],
    ["11", "12"],
  ]);
  const reverse = pairs([
    ["2", "6"],
    ["3", "6"],
    ["7", "8"],
    ["13", "12"],
  ]);
  const found = await uniqueMatches(
    ["1", "2", "3", "7", "9", "11"],
    async (query) =>
      query.includes("dr3_source_id BETWEEN") ? forward : reverse,
  );
  expect([...found]).toEqual([["7", "8"]]);
});

it("finds a competing DR3 star across a patch boundary by querying the DR4 patch", async () => {
  const edge = 1n << 43n;
  const first = {
    dr3_source_id: String(edge - 1n),
    source_id: String(2n * edge),
  };
  const other = { ...first, dr3_source_id: String(edge) };
  let checkedReverse = false;
  const found = await uniqueMatches([first.dr3_source_id], async (query) => {
    if (query.includes(`dr3_source_id BETWEEN 0 AND ${edge - 1n}`))
      return [first];
    expect(query).toContain(
      `(source_id BETWEEN ${2n * edge} AND ${3n * edge - 1n})`,
    );
    checkedReverse = true;
    return [first, other];
  });
  expect(checkedReverse).toBe(true);
  expect(found.size).toBe(0);
});
