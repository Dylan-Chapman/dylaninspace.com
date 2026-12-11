import path from "node:path";
import { describe, expect, it } from "vitest";
import { withOutDirIn } from "./out-dir.ts";

const project = path.resolve("/project");

describe("building in a copy of the project", () => {
  it("puts the site in the project's dist folder", () => {
    expect(withOutDirIn(["build"], project)).toEqual([
      "build",
      "--outDir",
      path.join(project, "dist"),
    ]);
  });

  it("keeps the output folder a build names, in the project", () => {
    expect(
      withOutDirIn(
        ["build", "--mode", "samples", "--outDir", "dist-samples"],
        project,
      ),
    ).toEqual([
      "build",
      "--mode",
      "samples",
      "--outDir",
      path.join(project, "dist-samples"),
    ]);
  });

  it("leaves a command that builds nothing as it is", () => {
    expect(withOutDirIn(["check"], project)).toEqual(["check"]);
  });
});
