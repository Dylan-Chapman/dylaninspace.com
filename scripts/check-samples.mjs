// Check the draft and the dev server's tools stay out of the built site, and the Pinwheel's article appears on its page.
import fs from "node:fs";
import path from "node:path";

const built = "dist-samples";
// The draft's title and its address both name it.
const draft = ["A draft that stays out of the built site", "/a-draft"];
const text = /\.(html|xml|txt|json|webmanifest)$/;

const leaks = fs
  .readdirSync(built, { recursive: true, encoding: "utf-8" })
  .filter((file) => text.test(file))
  .filter((file) => {
    const contents = fs.readFileSync(path.join(built, file), "utf-8");
    return draft.some((name) => contents.includes(name));
  });

if (leaks.length > 0) {
  console.error(
    `The sample draft appears in ${leaks.join(", ")}, but drafts must stay out of the built site.`,
  );
  process.exit(1);
}

// Tools only for the dev server, by an attribute each one's script or markup uses.
const devTools = {
  "The outline editor": "data-outline-editor",
  "The sky lookup": "data-sky-lookup",
};
const pagesAndScripts = fs
  .readdirSync(built, { recursive: true, encoding: "utf-8" })
  .filter((file) => /\.(html|js)$/.test(file))
  .map((file) => ({
    file,
    contents: fs.readFileSync(path.join(built, file), "utf-8"),
  }));

for (const [tool, attribute] of Object.entries(devTools)) {
  const toolLeaks = pagesAndScripts
    .filter(({ contents }) => contents.includes(attribute))
    .map(({ file }) => file);
  if (toolLeaks.length > 0) {
    console.error(
      `${tool} appears in ${toolLeaks.join(", ")}, but it must stay out of the built site.`,
    );
    process.exit(1);
  }
}

const pinwheel = fs.readFileSync(
  path.join(built, "images", "the-pinwheel-galaxy", "index.html"),
  "utf-8",
);
if (
  !/<a\b[^>]*href="https:\/\/en\.wikipedia\.org\/wiki\/Pinwheel_Galaxy"[^>]*>\s*Pinwheel Galaxy on Wikipedia/.test(
    pinwheel,
  )
) {
  console.error("The Pinwheel Galaxy's page is missing its Wikipedia link.");
  process.exit(1);
}
