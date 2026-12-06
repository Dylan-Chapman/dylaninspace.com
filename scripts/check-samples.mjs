// Run after building the samples: fail if the sample draft was built, since
// drafts are shown only by the dev server.
import fs from "node:fs";

const draft = "dist-samples/writing/a-draft";
if (fs.existsSync(draft)) {
  console.error(
    `The sample draft was built at ${draft}, but drafts must stay out of the built site.`,
  );
  process.exit(1);
}
