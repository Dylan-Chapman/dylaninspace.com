// The lint rules, including which folders' code may import from which.
import { defineConfig, type OxlintOverride } from "oxlint";

/**
 * The folders in the order code may import them: code may import only from
 * its own folder and the folders listed after it. Folders listed together
 * may not import from each other.
 */
const IMPORT_ORDER = [
  ["pages"],
  ["layouts"],
  ["site", "general"],
  ["home", "entries", "pieces", "images", "recordings"],
  ["common"],
  ["art"],
  ["utils"],
];

/** The order for the folders inside `components/images/`, by the same rule. */
const IMAGES_ORDER = [
  ["viewer"],
  ["depth", "side-view"],
  ["panel"],
  ["shared"],
];

/** The modules in `src/` that prepare entries for pages. */
const PAGE_MODULES = ["entries", "astronomy", "recording-files"];

const TOP_LEVEL = ["pages", "layouts"];

const pathOf = (folder: string) =>
  TOP_LEVEL.includes(folder) ? `src/${folder}` : `src/components/${folder}`;

const listed = (folders: string[]) =>
  new Intl.ListFormat("en", { type: "conjunction" }).format(folders);

const mayImportOnly = (folder: string, later: string[]) =>
  `Code in ${folder} may import only from its own folder${
    later.length > 0 ? ` and ${listed(later)}` : ""
  }.`;

/** Every folder in an order from its first level through `level`, other than `folder`. */
const notAfter = (order: string[][], level: number, folder: string) =>
  order
    .slice(0, level + 1)
    .flat()
    .filter((other) => other !== folder);

/**
 * Rules that stop code in each folder of a level from importing the
 * folders before it or beside it, whether the import starts with `@/` or
 * `../`. A relative import is judged by the folder name after its `../`s,
 * so a folder inside one of these must not share a name with another.
 * Only pages may import the modules in `PAGE_MODULES`, except that the header
 * reads the entries to leave a section with none out of the navigation. The
 * pattern matches the name with nothing or `.ts` after it, so imports from
 * `components/entries` still pass.
 */
function importPatternsFor(folder: string, level: number) {
  const others = notAfter(IMPORT_ORDER, level, folder);
  const message = mayImportOnly(folder, IMPORT_ORDER.slice(level + 1).flat());
  return [
    others.length > 0 && {
      regex: String.raw`^(@/|(\.\./)+)(components/)?(${others.join("|")})/`,
      message,
    },
    folder !== "pages" && {
      regex: String.raw`^(@/|(\.\./)+)(${PAGE_MODULES.filter(
        (module) => !(folder === "site" && module === "entries"),
      ).join("|")})(\.ts)?$`,
      message,
    },
  ].filter((pattern) => pattern !== false);
}

function importRulesFor(level: number): OxlintOverride[] {
  return IMPORT_ORDER[level].flatMap((folder) => {
    const patterns = importPatternsFor(folder, level);
    return patterns.length > 0
      ? [
          {
            files: [`${pathOf(folder)}/**`],
            rules: { "no-restricted-imports": ["error", { patterns }] },
          },
        ]
      : [];
  });
}

/**
 * The same for the folders inside `components/images/`. The last rule that
 * matches a file replaces the ones before it, so each repeats the rules for
 * `images` as a whole.
 */
function imagesImportRulesFor(level: number): OxlintOverride[] {
  const imagesLevel = IMPORT_ORDER.findIndex((it) => it.includes("images"));
  return IMAGES_ORDER[level].map((folder) => {
    const others = notAfter(IMAGES_ORDER, level, folder);
    const pattern = {
      regex: String.raw`^(@/components/images/|(\.\./)+)(${others.join("|")})/`,
      message: mayImportOnly(
        `images/${folder}`,
        IMAGES_ORDER.slice(level + 1).flat(),
      ),
    };
    const patterns = [
      ...importPatternsFor("images", imagesLevel),
      ...(others.length > 0 ? [pattern] : []),
    ];
    return {
      files: [`src/components/images/${folder}/**`],
      rules: { "no-restricted-imports": ["error", { patterns }] },
    };
  });
}

export default defineConfig({
  rules: {
    // Destructuring a property out to drop it, as in `const { position, ...rest } = node`, is intended.
    "no-unused-vars": ["warn", { ignoreRestSiblings: true }],
    // `new Array(n).fill(0)` is the clearest way to make a zero-filled array of a known length.
    "unicorn/no-new-array": "off",
  },
  overrides: [
    // Every folder but utils, which comes last and has its own rule below.
    ...IMPORT_ORDER.slice(0, -1).flatMap((_, level) => importRulesFor(level)),
    ...IMAGES_ORDER.flatMap((_, level) => imagesImportRulesFor(level)),
    {
      // Code in utils runs in tests and build scripts without Astro, so it
      // imports nothing else from the site and nothing from Astro. It reaches
      // the rest of utils with `./` or `@/utils/`, so an import starting with
      // `../` could only lead out of the folder.
      files: ["src/utils/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["@/**", "!@/utils/**", "../**"],
                message:
                  "Code in utils may import only from utils, using `./` or `@/utils/`.",
              },
              {
                regex: String.raw`^astro([:/]|$)`,
                message:
                  "Code in utils runs in tests and build scripts without Astro, so it may not import Astro.",
              },
            ],
          },
        ],
      },
    },
    {
      // Astro generates this file and expects its triple-slash references.
      files: ["src/env.d.ts"],
      rules: { "typescript/triple-slash-reference": "off" },
    },
  ],
});
