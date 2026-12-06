// Run after building the samples: fail if the sample draft appears anywhere
// in them, such as its own page, a list, the archive or the sitemap, since
// drafts are shown only by the dev server.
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
