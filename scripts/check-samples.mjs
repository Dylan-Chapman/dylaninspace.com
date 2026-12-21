// Check the draft and the outline editor stay out of the built site, and the Pinwheel's article appears on its page.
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

// The outline editor is only for the dev server.
const editorLeaks = fs
  .readdirSync(built, { recursive: true, encoding: "utf-8" })
  .filter((file) => /\.(html|js)$/.test(file))
  .filter((file) =>
    fs
      .readFileSync(path.join(built, file), "utf-8")
      .includes("data-outline-editor"),
  );

if (editorLeaks.length > 0) {
  console.error(
    `The outline editor appears in ${editorLeaks.join(", ")}, but it must stay out of the built site.`,
  );
  process.exit(1);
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
