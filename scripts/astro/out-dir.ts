/** Where a build in a copy of the project puts the built site. */
import path from "node:path";

/**
 * The arguments for an Astro command run in a copy of the project, with a
 * build's output folder pointed back at the project itself, so the built
 * site goes to dist/ or dist-samples/ as usual.
 */
export function withOutDirIn(args: string[], project: string) {
  if (args[0] !== "build") return args;
  const at = args.indexOf("--outDir");
  const outDir = at === -1 ? "dist" : args[at + 1];
  const rest = at === -1 ? args : args.toSpliced(at, 2);
  return [...rest, "--outDir", path.resolve(project, outDir)];
}
