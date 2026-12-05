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

/** Joins the details shown in a label, such as kind, date and length, leaving out empty ones. */
export function joinDetails(...details: (string | undefined)[]) {
  return details.filter(Boolean).join(" · ");
}
