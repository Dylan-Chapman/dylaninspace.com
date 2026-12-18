/** Match stars across Gaia releases only when each points to the other alone. */
type Match = { source_id: string; dr3_source_id: string };

// The high bits of a Gaia number identify a patch of sky.
// Grouping adjacent patches keeps the query short.
export function sourceRanges(ids: string[], column = "source_id") {
  const patches = new Set(ids.map((id) => BigInt(id) >> 43n));
  const intervals: { first: bigint; last: bigint }[] = [];
  for (const patch of [...patches].sort((a, b) => Number(a - b))) {
    const first = patch << 43n;
    const last = ((patch + 1n) << 43n) - 1n;
    const previous = intervals.at(-1);
    if (previous && previous.last + 1n === first) previous.last = last;
    else intervals.push({ first, last });
  }
  return intervals
    .map(({ first, last }) => `${column} BETWEEN ${first} AND ${last}`)
    .join(" OR ");
}

export async function uniqueMatches(
  ids: string[],
  lookup: (query: string) => Promise<Match[]>,
) {
  function matches(numbers: string[], column: keyof Match) {
    return lookup(`SELECT source_id, dr3_source_id
FROM gaiadr4.dr3_neighbourhood
WHERE probable_match = 'true' AND (${sourceRanges(numbers, column)})`);
  }
  const unique = new Map<string, string>();
  if (!ids.length) return unique;
  const forward = Map.groupBy(
    await matches(ids, "dr3_source_id"),
    (row) => row.dr3_source_id,
  );
  for (const id of ids) {
    const rows = forward.get(id);
    if (rows?.length === 1) unique.set(id, rows[0].source_id);
  }
  if (!unique.size) return unique;

  // Another DR3 star can match the same DR4 source from outside the
  // original sky patches. Search by DR4 number to include it.
  const reverse = Map.groupBy(
    await matches([...unique.values()], "source_id"),
    (row) => row.source_id,
  );
  for (const [id, next] of unique) {
    const rows = reverse.get(next);
    if (rows?.length !== 1 || rows[0].dr3_source_id !== id) unique.delete(id);
  }
  return unique;
}
