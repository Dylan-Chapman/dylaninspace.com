/** When a photograph's light left, and the nights it was gathered in the backyard. */
import { countInWords } from "@/utils/number-words";
import { formatLightYears } from "@/utils/object-size";

const monthAndYear = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** "in January 2023", "between October and November 2022", "between December 2022 and January 2023". */
function monthsOf(first: Date, last: Date) {
  const [from, to] = [monthAndYear.format(first), monthAndYear.format(last)];
  if (from === to) return `in ${to}`;
  const [month, year] = from.split(" ");
  return `between ${year === to.split(" ")[1] ? month : from} and ${to}`;
}

/** "gathered over six nights in my backyard in January 2023", or "gathered in my backyard on the night of January 8, 2023". */
export function whenGathered(nights: Date[]) {
  const sorted = [...nights].sort((a, b) => a.getTime() - b.getTime());
  if (sorted.length === 1)
    return `gathered in my backyard on the night of ${fullDate.format(sorted[0])}`;
  return `gathered over ${countInWords(sorted.length)} nights in my backyard ${monthsOf(sorted[0], sorted.at(-1)!)}`;
}

/** "Left 4,600 years ago, gathered over six nights in my backyard in January 2023". */
export function lightArrival(distance: number, nights: Date[]) {
  const years = formatLightYears(distance).replace("light-year", "year");
  return `Left ${years} ago, ${whenGathered(nights)}`;
}
