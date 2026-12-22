/** Running ffmpeg, which reads and writes audio files and has to be installed. */
import { spawnSync } from "node:child_process";
import { fail } from "./fail.ts";

/** What ffmpeg, or its ffprobe, writes when run with these arguments. */
export function run(
  program: "ffmpeg" | "ffprobe",
  args: string[],
  input?: Uint8Array,
): Buffer {
  const { stdout, stderr, error, status } = spawnSync(
    program,
    ["-v", "error", ...args],
    { input, maxBuffer: 2 ** 30 },
  );
  if (error && "code" in error && error.code === "ENOENT") {
    fail(
      `This needs ${program}. Install ffmpeg from https://ffmpeg.org, and check that it's on the PATH.`,
    );
  }
  if (error || status !== 0) fail(`${program}: ${error?.message ?? stderr}`);
  return stdout;
}
