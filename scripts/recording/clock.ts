/** The seconds in a time written as "1:30", "1:02:03" or "90", or nothing if it isn't one. */
export function secondsIn(time: string) {
  if (!/^(\d+:){0,2}\d+(\.\d+)?$/.test(time)) return undefined;
  return time.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
}
