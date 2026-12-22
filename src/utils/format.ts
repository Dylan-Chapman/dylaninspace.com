const parts = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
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

/** "Dec 2, 2026", the form dates take in labels. */
export function formatDate(date: Date) {
  const { day, month, year } = dateParts(date);
  return `${month} ${day}, ${year}`;
}

/** A length of time, or a moment in a recording, as minutes and seconds, such as "1:05". */
export function clockTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** A frequency, such as "850 Hz" or "2.4 kHz". */
export function formatFrequency(hertz: number) {
  const tens = Math.round(hertz / 10) * 10;
  if (tens < 1000) return `${tens} Hz`;
  const kilohertz = hertz / 1000;
  return `${kilohertz.toFixed(kilohertz < 9.95 ? 1 : 0)} kHz`;
}

/**
 * The span from the first date to the last, written as briefly as reads
 * clearly: "Jan 3–10, 2023", "Dec 28, 2022 – Jan 4, 2023".
 */
export function dateRange(dates: Date[]) {
  const times = dates.map((date) => date.getTime());
  const first = dateParts(new Date(Math.min(...times)));
  const last = dateParts(new Date(Math.max(...times)));
  if (first.year !== last.year)
    return `${first.month} ${first.day}, ${first.year} – ${last.month} ${last.day}, ${last.year}`;
  if (first.month !== last.month)
    return `${first.month} ${first.day} – ${last.month} ${last.day}, ${last.year}`;
  if (first.day !== last.day)
    return `${first.month} ${first.day}–${last.day}, ${last.year}`;
  return `${last.month} ${last.day}, ${last.year}`;
}
