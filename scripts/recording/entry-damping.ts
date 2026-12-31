/** Reads which patches of a recording its entry asks to turn down. */
import { dampingSchema } from "../../src/damping-schema.ts";
import type { Patch } from "../../src/utils/damping.ts";
import { readEntry } from "../shared/entry.ts";
import { fail } from "../shared/fail.ts";

export function patchesIn(folder: string): Patch[] {
  const { file, frontmatter } = readEntry(folder);
  if (frontmatter.damping === undefined) return [];
  const { data, error } = dampingSchema.safeParse(frontmatter.damping);
  if (!data) {
    const problems = error.issues.map(
      ({ path, message }) => `${["damping", ...path].join(".")}: ${message}`,
    );
    return fail(`${file}: ${problems.join("\n")}`);
  }
  return data.patches;
}
