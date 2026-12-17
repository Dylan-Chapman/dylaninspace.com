## Code and Standards

- Read `docs/architecture.md` before adding or moving code: it lists what each folder holds, which folders may import from which, and where common changes go.
- Read `docs/spec.md` before adding a page, section or feature: it lists what the site is for and what it deliberately leaves out.
- Read `docs/viewer.md` before changing the viewer or the 3D view: it says what the reader can do in them, and why they behave as they do.
- Never manually edit lockfiles such as `package-lock.json`; those are package-manager-owned files.
- Everything uses American spelling (`color`, `center`, `organize`, `gray`), code and prose alike.
  Use 'farther' for distance and 'further' for degree or 'more'.
  Dates are written month first, as "Dec 2, 2026" or "January 8, 2023", never "02 Dec 2026".
- Optional boolean props default to false and are named for what turning them on does, so adding the bare attribute changes the behavior (`hide-glyph`, `full-bleed`).
- Markdown and MDX, docs and entries alike, put each sentence on its own line and never wrap a sentence, so changing a word changes only its own line.
  In a list, a sentence after the first goes on its own line, indented under the item.
- Docs use lists rather than tables for anything written in sentences.
  Prettier pads every row of a table to its longest cell, so changing one cell rewrites the whole table.
  A table is fine for short, record-like rows, such as a credits file.

### Running checks

Run `npm run build` before committing.
It lints the code with oxlint, which also checks the import order in `docs/architecture.md`, checks its formatting with Prettier, checks that no line of a wrapped comment is wider than 80 characters, and looks for unused files, exports and packages with Knip (`npm run lint` on its own), then runs the tests (`npm test` on its own), then checks types, then fails on Astro and Markdown errors that the dev server only logs, and it confirms that dev-only pages such as `/design` stay out of the built site.
The tests cover the site's pure code, the parts that need no browser.
When you add or change pure code, add a test beside it as `<name>.test.ts` that states its rules as examples.
Then run `npm run build:samples`, which builds the sample entries in `samples/`, so a change to a piece's or an image's page is checked even before the site has entries of its own.
Add a sample when a new feature needs one.
While a dev server is running, both builds run Astro in a copy of the project in `node_modules/.cache/astro-beside-dev/`, so they don't replace the entries the dev server shows; an error from `astro check` then names a file in that copy.
Fix the error in the project's own file, never in the copy: the next build overwrites the copy, so an edit there is lost without warning.

Knip follows imports from the entry points named in `knip.json` and from the ones its Astro and Vitest plugins find.
When it reports something unused, remove it rather than ignoring it; ignore it in `knip.json` only when it's used in a way Knip can't see, with the reason beside it.

`npm run format` formats everything Prettier checks.
It never rewraps prose, so each sentence stays on its own line.
It never rewraps comments either, so when a comment takes more than one line, wrap it by hand within 80 characters, the width Prettier keeps code to.
A comment kept to one line may run longer, since splitting it would only leave a word or two on a line of their own.
For the same reason, a comment's last line may run one word past 80.
A line with a URL may run longer too, since a URL can't be broken.
In MDX it formats the Markdown but leaves components such as figures as they are written, since it formats them as the older MDX 1 would and can turn a figure into inline text.

### Human-facing language

Page text, alt text, code comments and commit messages are read by someone who hasn't followed your implementation.
Write as you would naturally explain something to a friend.
For comments, that means a brief explanation, not an essay; the next section says when a comment is needed at all.

- Use the words in `docs/glossary.md` for the site's concepts (writing, image, note, surface, glyph and so on), and not the ones it lists to avoid.
- Use plain verbs and make relationships explicit.
  Avoid stacked nouns, metaphorical verbs ("carries", "owns", "surfaces", "lands"), and words borrowed from code when the reader wouldn't use them.
- Lead with what something does or what the reader should do; constraints and implementation details come after.
- A few extra words are better than a sentence the reader has to unpack.
  Terse is not the same as clear.
- Published text uses typographic punctuation: curly quotes and apostrophes, en dashes for ranges, em dashes for breaks.
  Markdown and MDX get these from the processor's smart punctuation; type them directly in `.astro` files.
  Code, commit messages and docs use straight quotes.
- Alt text describes what the image shows, for someone who can't see it, not what it is for.
- Before finishing, read human-facing text on its own, without the code in mind.
  If it sounds unnatural, leaves relationships implicit, or requires a second read, rewrite it.

### Code that explains itself

Code explains itself through its structure and names, so most of it needs no comment.
Comments explain intent, non-obvious invariants, and required platform contracts, not the obvious mechanics of the code, and they are brief.

- Name modules, functions and constants for what they do, so a reader can follow the code without a comment.
  When a comment explains what a value or a step is, a better name usually replaces it.
- Give each module a one-line heading that says its job.
- Prefer small modules with one job each, and keep a constant next to the code that uses it.
- Keep a comment only for a reason a reader couldn't see from the code:
  - a value tuned by eye or measured, saying in a line or two what it was matched to;
  - a workaround for a browser or platform;
  - an invariant that another part of the code depends on.
- Don't describe step by step what a function does when its name and its calls already say it.
- Don't restate in a comment what a test's name already says; the tests state the rules as examples.
- Write in present tense.
  Leave out refactor history and notes about minimum supported versions.
- Don't point to another file or function as the source of truth; those references go stale.
- If code has to work around a compatibility assumption, explain it once, next to the workaround.
  Rather than repeating that explanation where the code is used, add a test that fails without the workaround, when its code needs no browser.
- Don't let conversations creep into comments, go into monologues about things the code already clearly demonstrates, or do heavy narration.

Examples:

- ✗ "Glyph owns the per-entry seed and surfaces it as rings"
  ✓ "Draw an entry's glyph from its slug, so the same entry always gets the same glyph"
- ✗ "Notes sit in the margin when wide."
  ✓ "On screens at least 80rem wide, notes move into the right margin beside the paragraph that refers to them."
- ✗ A paragraph on how the glow was worked out, step by step, above three constants.
  ✓ "Matched by eye to the stars on the Rosette's photograph."

### Links

- A link's text says where it goes ("All writing", "Collected light ↗"), never "here" or "read more".
- Links to other sites open in a new tab and end with "↗" when they appear in labels or captions.
  In running text, the Markdown processor adds the new-tab attributes and no mark is needed.

### Design reviews

When asked to review the design of a page or feature, question the decisions themselves, not only how they were built.
Earlier choices are open to challenge.
Explain why an alternative would be better.

- **The reader:** walk through what someone is actually trying to do, using realistic content: find a piece of writing, read it to the end, look at a photograph closely, find what's new since their last visit.
  Look for steps that could be removed.
- **Reading comfort:** line length, text size and contrast work on both sky and paper, on a phone and on a wide screen.
- **Restraint:** each page has at most one atmospheric moment.
  Decoration that doesn't help the reader is removed, following the keep/drop list in `docs/spec.md`.
- **Empty and edge states:** an empty archive, an entry with no image, a very long title, and a note with a long quotation all look intentional.
- **Consistency:** similar things look and behave the same way across pages and use the existing components.
- **Convenience:** keyboard use, links that can be shared, and narrow screens are handled where readers would want them.
- **Missed opportunities:** point out obvious behavior a reader would expect that is missing, even if nobody asked for it.

### Code reviews

When reviewing a branch, look beyond correctness for:

- **Architecture:** code is in the folder `docs/architecture.md` assigns it, and imports follow its allowed directions.
- **Organization:** each file and each function does one job.
  A page or a larger component is mostly made of smaller components, rather than holding long stretches of markup and logic of its own.
- **Reuse:** existing components, helpers, and Astro or Tailwind features are used instead of new versions of the same thing.
- **Duplication:** repeated markup, text or class strings are moved into shared components.
  Styling goes through the theme tokens and semantic utilities in `src/css/style.css` (`text-ink`, `border-rule`, `label`), not one-off colors or long class strings copied between pages.
- **Simplicity:** nothing is more general, layered or configurable than the current need requires.
  Client-side JavaScript is added only when the page can't work without it.
- **Tests:** new behavior in pure code has a test beside it that states the rule as examples.
  A workaround in code that needs no browser has a test that fails without it, so the bug it works around can't come back unnoticed.
- **Generated art:** a change to how glyphs, deckled edges, the horizon or other seeded art is drawn changes it on every page that uses it.
  Make that change on purpose and look over the result before committing.
  Snapshot tests fail on any change to the drawings; after a deliberate one, update them with `npx vitest run -u`, and look over the snapshot diff with the change.
- **Comments and text:** comments and page text follow the "Human-facing language" rules above.
  Flag comments that narrate the code.
