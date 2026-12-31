/** The rules for a recording's `damping`, for the site's build and for the script that applies it. */
import { z } from "astro/zod";
import { LEAST_FADE, MOST_DECIBELS } from "./utils/damping.ts";
import { HIGHEST_HERTZ, LOWEST_HERTZ } from "./utils/frequency-scale.ts";

const hertz = z.number().min(LOWEST_HERTZ).max(HIGHEST_HERTZ);

const patch = z
  .strictObject({
    from: z.number().nonnegative(),
    to: z.number(),
    low: hertz,
    high: hertz,
    decibels: z.number().positive().max(MOST_DECIBELS),
    fade: z.number().min(LEAST_FADE).max(1),
  })
  .refine(({ from, to, low, high }) => from < to && low < high, {
    message:
      "A patch's `from` has to be below its `to`, and `low` below `high`.",
  });

export const dampingSchema = z.strictObject({
  sound: z.string(),
  patches: z.array(patch).min(1),
});
