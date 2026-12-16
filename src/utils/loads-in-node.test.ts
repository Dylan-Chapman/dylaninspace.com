/** The site's modules that the catalog and star scripts import load in plain Node, which runs those scripts. */
// So they import each other by relative paths with the extension, never by `@/`.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vitest";

function siteModulesTheScriptsImport(): string[] {
  const modules = new Set<string>();
  for (const script of fs.globSync("scripts/**/*.ts")) {
    if (script.endsWith(".test.ts")) continue;
    const source = fs.readFileSync(script, "utf8");
    for (const [, from] of source.matchAll(
      /^import (?!type )[^;]*?from "((?:\.\.\/)+src\/[^"]+\.ts)"/gm,
    )) {
      modules.add(path.resolve(path.dirname(script), from));
    }
  }
  return [...modules].sort();
}

function loadInNode(module: string) {
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      "await import(process.argv[1])",
      pathToFileURL(module).href,
    ],
    { stdio: "pipe" },
  );
}

test("the scripts import some of the site's modules", () => {
  expect(siteModulesTheScriptsImport().length).toBeGreaterThan(0);
});

test.each(siteModulesTheScriptsImport())("Node loads %s", (module) => {
  expect(() => loadInNode(module)).not.toThrow();
});
