const parts = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** A date's day, short month and year, read in UTC so a date-only value stays on its day. */
export function dateParts(date: Date) {
  const get = (type: string) =>
    parts.formatToParts(date).find((part) => part.type === type)!.value;
  return { day: get("day"), month: get("month"), year: get("year") };
}

/** "02 Dec 2026", the form dates take in labels. */
export function formatDate(date: Date) {
  const { day, month, year } = dateParts(date);
  return `${day} ${month} ${year}`;
}

/**
 * The span from the first date to the last, written as briefly as reads
 * clearly: "03–10 Jan 2023", "28 Dec 2022 – 04 Jan 2023".
 */
export function dateRange(dates: Date[]) {
  const times = dates.map((date) => date.getTime());
  const first = dateParts(new Date(Math.min(...times)));
  const last = dateParts(new Date(Math.max(...times)));
  if (first.year !== last.year)
    return `${first.day} ${first.month} ${first.year} – ${last.day} ${last.month} ${last.year}`;
  if (first.month !== last.month)
    return `${first.day} ${first.month} – ${last.day} ${last.month} ${last.year}`;
  if (first.day !== last.day)
    return `${first.day}–${last.day} ${last.month} ${last.year}`;
  return `${last.day} ${last.month} ${last.year}`;
}
