# Architecture

How the code is arranged and which rules keep it that way.
What the site is for is in [`spec.md`](spec.md); the words it uses are in [`glossary.md`](glossary.md).

The site is static: Astro builds every page to HTML at build time, and the browser runs only small scripts that a page can't work without, such as updating the moon phase.
Notes open without a script.

## Folders

```text
src/pages/                 one file per route: the home page, writing/ and images/ (each a list and a page
                           per entry), the archive, about and the 404 page, and files made when the site is
                           built: the favicons and home screen icon, the share images (share/), an
                           image's stars for its 3D view (images/<slug>/stars.bin) and their
                           details in groups (images/<slug>/stars/<group>.json), the sitemap
                           and robots.txt. [design].astro is the design specimen,
                           design/[shell].astro shows each page shell with sample content, with
                           the sample Rosette's stars and star details from design/samples/ for
                           its 3D view, design/stars/[slug].astro draws an image's stars over its
                           photograph, and glyphs/[explore].astro looks through seeds for an
                           entry's glyph; these are built only by the dev server (npm run dev →
                           /design, /design/home, /design/stars/<slug>, /glyphs/explore)
src/layouts/               Base.astro is the HTML document: head, fonts, SEO tags and page transitions.
                           Page.astro puts the header, a page's heading, what it holds and the footer on
                           the sky. The page shells build on Page: HomePage, IndexPage (a section page, the
                           archive or the 404 page), PiecePage and ImagePage
src/components/site/       the header and footer that every page shares
src/components/home/       parts used only on the home page: the dusk sky with its hills, and the
                           "Lately" passage
src/components/entries/    lists of entries: the list of pieces with their tags and dates, the
                           archive with a sheet of paper for each year, and the links at the end of an
                           entry to the newer and older one
src/components/pieces/     a piece's article (its header and the column its text and notes sit in),
                           and what an entry's text can hold: figures, notes, and reference cards for
                           Wikipedia and Stanford Encyclopedia of Philosophy articles. mdx-components.ts lists the ones an entry can use
                           without importing them, and the one that serves images written in Markdown
                           at several widths
src/components/images/     the image card, an image's row in the list of images, the observation log, and
                           the helper both the viewer and the 3D view use to measure where a pointer is.
                           viewer/ holds the viewer a photograph opens in: photo-viewer.ts connects
                           the rest, which read and write the viewer's address, keep the browser's
                           history in step with it, zoom and move the photograph with the pointer
                           and keys, load the full-size file, fit the viewer to a zoomed-in page,
                           and switch to the 3D view, which loads only when it's opened.
                           depth/ holds the 3D view: depth-view.ts opens it and connects the rest,
                           which draw the photograph and stars, move the reader, follow the wheel,
                           pointer and keys, find and mark stars, and show the distance scale and
                           the star panel, each part's markup in a component beside its script.
                           depth/star-description/ writes the star panel's sentences and details,
                           one module for each thing it describes: a star's distance, temperature,
                           changes in brightness and what SIMBAD lists, then the summary and the
                           details that put them together
src/components/common/     small parts that any page uses: paper, the page heading, section labels,
                           an entry's details line, links with arrows, lists of details, and the line a
                           list shows when it's empty
src/components/art/        generated art: glyphs, the paper's deckled edges, the horizon and its reeds, the moon. Each
                           is drawn from a seed or a date and imports only from utils. glyph-explorer/
                           holds the glyph explorer's script and its list of forms
src/components/general/    the SEO head tags
src/utils/                 plain functions with no Astro imports: the seeded random numbers, the glyph
                           forms and the image files drawn from them, the moon's phase and the browser script that
                           keeps today's moon current, fetching reference card text and saving it in
                           node_modules/.cache/, the type of a link to another entry, and an image's
                           stars: where a plate solve puts a point of the sky on the photograph, and
                           writing and reading stars.bin and the shape of the star details
src/plugins/               Sätteri plugins for Markdown and MDX: turning footnotes into notes, and opening
                           links to other sites in a new tab
src/css/style.css          Tailwind, the theme tokens, the sky and paper surfaces, how paper is drawn, and
                           the site's own utilities (label, page-width, accent-rule)
src/assets/                images processed by astro:assets. Placeholders by other people go in
                           src/assets/placeholders/ with a CREDITS.md listing each file's source and license.
                           textures/ holds the textures of the sky and paper, used from style.css: the
                           sky's haze, drawn as SVG and saved as an image, a scanned paper grain credited
                           in its own CREDITS.md, and the grain images made from it by
                           scripts/make-grain.mjs
scripts/                   tools that aren't part of the site: make-grain.mjs makes the haze and grain
                           images for the sky and paper (npm run grain), fetch-stars.mjs fetches an
                           image's stars from the Gaia catalog (npm run stars), and check-samples.mjs
                           checks that the sample draft stays out of the built samples
src/config.mjs             the site's title, URL, place and coordinates, and the site's glyph
src/content/               the entries and the site's own text, as Markdown and MDX: writing/ has a file
                           per piece, images/ a folder per image holding its index.mdx, photographs and
                           any star data (stars.bin and star-details.json), and
                           site/ the about page and the Lately passage. Each entry folder has a
                           _template.mdx to copy; files starting with an underscore are left out
samples/                   sample entries that use every page and feature, including a draft and a very
                           long title, built in place of the site's own entries by npm run build:samples,
                           which the GitHub workflow runs on every push. They are never part of the site
src/content.config.ts      the collections and the frontmatter each entry takes
src/entries.ts             reading the collections for pages: published entries newest first, their
                           links, glyphs, tags and reading times, and where an image's stars are. Drafts
                           are shown by the dev server only
design/                    reference material that is not built: the concept images and the Markdown style guide
public/                    files served as they are
vitest.config.ts           runs the tests through the site's own Vite config, so they import as the site does
```

## Tests

A module's tests sit beside it as `<name>.test.ts`, such as `travel.test.ts` next to `travel.ts`.
Examples that several test files share go in a helper beside them, such as `star-description/test-helpers.ts`.
Vitest runs them with `npm test`, and `npm run build` runs them too.
Astro builds only what pages import, so the tests never reach the built site.

The tests are for code that needs no browser, such as the math of the 3D view, the stars.bin layout and the rules that describe a star.
They state those rules as examples with realistic made-up values, so a test's name reads like the rule and a refactor can't change the rule without a test failing.
A test of a rule checks what was decided, such as which sentence the panel chose and the numbers in it, not the exact words, so rewording a sentence doesn't break the rules' tests.
The exact words are checked in one place, in inline snapshots; after rewording on purpose, `npx vitest -u` updates them, and the diff shows what changed.
Values that were tuned by eye, such as how fast dragging moves the view, aren't tested, so retuning them breaks nothing.
Code that draws with WebGL or handles the pointer isn't tested; check it in the browser instead.
Code that is pure except for a value from the browser, such as the screen's pixel ratio or the canvas's size, takes that value as an argument instead of reading it from `window` or the page, so its tests can pass a plain number or object.
A test that shows a bug the code still has is marked with `it.fails` and a one-line reason, so it passes until the bug is fixed and then reminds whoever fixed it to remove the mark.

## Import order

Code may import only from its own folder and the folders listed after it:

```text
pages  →  layouts  →  site  →  home, entries, pieces, images  →  common  →  art  →  utils
```

Each name after `layouts` is a folder in `components/`.
`src/entries.ts` is used by pages only.
`utils` imports nothing else from the site and nothing from Astro.
Files that a browser script imports, such as `moon.ts`, must not import Node modules either; the reference card helpers read and write their cache with Node, and glyph images are drawn with sharp, so they run only at build time.
Art components import only from `utils`, so they can be used on any surface and on any page.

## Page shells

Every page is built on one of four shells in `src/layouts/`, so pages share the same edges and spacing and a new page only supplies its content:

- `HomePage`: the introduction and the site's glyph on the dusk sky, then the content, which overlaps the hills.
- `IndexPage`: a heading on the sky, then a list, for a section page or the archive, or links elsewhere for the 404 page.
- `PiecePage`: the piece's sheet of paper, with its heading on the paper, then links to the newer and older piece and to all writing.
  The menu above links to each section, so pages don't start with a link back to theirs.
- `ImagePage`: the photograph centered on the sky, as large as fits on the first screen and reaching both edges of a phone's screen.
  Under it is a sheet of paper as wide as the page, with the heading centered at its top; the photograph leaves room for the first line of the title, so the title is never cut in half by the bottom of the screen.
  The sheet holds the text after the heading, in a column centered under the heading, with its notes opening under the line, and, for astrophotography, the observation log under the text on the same sheet, then links to the newer and older image.
  The photograph opens in the viewer, the one place the site needs JavaScript to work as intended; without it, the photograph links to its full-size file.
  While the viewer is open the address ends in `#photograph`, so the back button closes it and a link with that ending opens it.
  Pinching inside the viewer never zooms the page, so the viewer's controls can't end up off screen.
  On a page that was already zoomed in, the viewer is laid out at the size of the whole screen and shrunk to the part of the page on screen, so it looks the same as on a page that isn't zoomed; its scripts measure pointers in the stage's own pixels for this reason.
  The rest of the site can still be zoomed as usual.
  An image with star data adds a "3D" button that switches the viewer to its 3D view, and a "View in 3D" bar under the photograph, inside its outline, that opens the viewer straight into it.
  The 3D view's address ends in `#3d` instead.
  Once the reader leaves Earth, the address also says where they are, such as `#3d?ly=3270&ra=98.0123&dec=4.9061` (light-years from Earth, then the right ascension and declination of the middle of the view).
  A star the reader has chosen adds its own right ascension and declination, such as `&star=98.11234,4.71556`.
  So a copied address or a link in an entry's text opens the 3D view at that place, with that star chosen.

Each shell is built on `Page`, which places the header, the heading, the content and the footer in a grid.
Everything lines up with the edges of the header's rule (`page-width`).
Every page opens with `PageHeading`: a label, the title, a line under it, an entry's details and the accent rule, with optional art to its right.
Spacing between those parts belongs to `Page` and the shells, not to the pages.

## Styling

- **Tokens first.** Colors, fonts and the label size are theme tokens in `@theme` in `style.css`.
  Components use the semantic tokens (`text-ink`, `text-ink-muted`, `border-rule`, `text-accent`, `bg-surface`) so the same component works on sky and on paper.
  Raw palette colors (`bg-rose-200`, `text-clay-600`) are for the few places that must look the same on both.
- **Surfaces.** The page itself is sky.
  Anything on paper uses the `Paper` component, which sets the paper surface's tokens for what is inside it and draws the paper behind it: its color, texture, shadow and a deckled edge.
  The paper is drawn on two layers behind the content, the front one set in a pixel so that a thin dark rim follows the edge.
  The sky and the paper have the same scanned grain, so they look like one paper stock in two colors.
  The grain is not blended in the browser, because Firefox redoes blends on every frame while a page scrolls: `npm run grain` works out how the scanned grain (`fiber.webp`) looks over the sky and over the paper and saves each as a transparent image (`grain-dark.webp`, `grain-light.webp`).
  The sky's haze is drawn by noise filters in `sky.svg`, but the page shows `sky.webp`, which the same command saves from it: phones take several seconds to draw the filters again after every zoom.
  The paper lies flat, with only a small shadow, and a warm shade fades in from its edges.
  The home page's dusk sky gets the same grain.
  The deckled edge is a CSS mask: `PaperEdges`, which `Base.astro` places once in every page's head, draws four thin uneven strips as small vector images, and the mask repeats them along each side and cuts them out.
  Each piece of paper starts the strips at a different point (`--paper-shift`, from its seed), so neighbors differ.
  The shadow is a plain `box-shadow` on the element.
  Nothing here is redrawn while scrolling, and a tall sheet costs no more than a short card.
  A piece's callouts are drawn the same way from CSS, since they come from Markdown.
- **Repeated class strings become components.** When the same group of classes appears in two places, it becomes a component or an `@utility`.
  `page-width` sets every page's content width and side padding, `reading-width` the widest a column of running text gets, `label` the small mono text, `caption` the mono text under a figure, and `accent-rule` the short line under a title.
- **Shared parts over hand-built ones.** Text that someone writes and a label shows, such as a tag or a filter's name, goes through `LabelText`, which keeps Greek letters out of the capitals so "Hα" doesn't read as "HA".
  An entry's kind, date and length go through `Details`, links such as "All writing →" and "← All images" through `ArrowLink`, label-and-value lists through `DetailList`, and every heading over part of a page through `SectionLabel`, which always ends in a rule.
  Paper has its own padding; a padding class on it replaces that, and `p-0` removes it when a link inside should fill the paper.
- **A piece's text is styled globally.** Pieces are MDX, so their paragraphs, headings, links, quotations (shown as callouts), figures and notes are styled by `.piece-body` in `style.css` rather than inside a component.
  In a piece, `with-dropcap` gives the first paragraph a drop cap; an image's text, often only a few lines, has none.
- **Every palette color is always available** as a CSS variable (`@theme static`), so CSS and the specimen can use colors that no class uses yet.

## Generated art

Glyphs, the deckled edges and the horizon are drawn at build time from a seed with `utils/random.ts`, so a page's art is the same on every build.
A glyph's seed is its entry's slug.
Changing how an art component draws changes it on every page that uses it, so look over the specimen page before committing such a change.

A glyph is drawn in one of the forms in `utils/glyphs/`, contour rings unless it is given another.
Its `size` is the width in pixels it's shown at, which sets how many lines it draws: its lines are the same width at any size, so a smaller glyph draws fewer to keep from becoming a smudge.
CSS still sets the width on the page.
The glyph explorer at `/glyphs/explore` looks through seeds for a form and copies the choice as frontmatter (`glyph:` with its form, seed and settings).
Once glyphs are chosen by hand, a form's code decides how they look, so change a form only on purpose and compare glyphs in the explorer before and after.

Values that can be worked out from an entry, such as its glyph, reading time or the moon phase on a date, are calculated when needed and never written into frontmatter.
A glyph chosen by hand in the explorer is a decision rather than a calculation, so its form and seed can be written there.

## Notes and Markdown

Pieces are written in MDX.
The Markdown processor is Sätteri, configured in `astro.config.mjs`:

- `plugins/notes.js` turns Markdown footnotes (`[^1]`) into notes: a `Note` holding the note's text where the footnote is referred to.
  It runs on MDX files only, since it inserts components.
  A note is shown inside the paragraph that refers to it, so it can hold only paragraphs of text; a list or a code block in one stops the build with an error.
- A note's number is the label of a hidden checkbox, and checking it shows the note, so notes open without JavaScript.
  Notes move into the right margin only where the text's column has the class `notes-in-margin`, which `Piece` adds; an image's text has no room beside it, so its notes always open under the line.
- A piece has no list of its notes at the end: every note is already beside its line or opens where it is referred to, so a list would only repeat them.
  Articles worth pointing to go in reference cards in the text.
- `plugins/external-links.js` opens links to other sites in a new tab.
- Smart punctuation is on, so pieces get curly quotes and real dashes from straight ones.

## Star data

An astrophotography image can have a 3D view, which places the photograph at the photographed object's distance among the real stars in front of and behind it.
Its `depth` frontmatter gives that distance, the photograph with its stars removed, and the plate solve, which says where the photograph points on the sky.
`npm run stars -- <the entry's folder>` asks the ESA Gaia Archive for every star inside the photograph and a little way past its edges, with the distances Bailer-Jones et al. worked out from Gaia's parallaxes, and saves them in the entry's folder as `stars.bin`.
It then asks SIMBAD which of those stars it lists, trying a mirror of SIMBAD when SIMBAD's own service is down.
The queries name only the patch of sky, and their answers are kept in `node_modules/.cache/stars/` so running the script again doesn't ask again.
Before saving, the script checks the plate solve by finding moderately bright stars on the photograph where it puts them.

`stars.bin` holds, for each star from brightest to faintest, where it falls on the photograph in pixels, its distance and the range it probably lies in, in light-years, and its brightness and color as Gaia measured them.
`utils/stars.ts` writes and reads it, so the script and the browser share one definition of the layout; change the layout only there, and bump its version so old files are refused.
The star check at `/design/stars/<slug>` rings each star on the photograph, to look over after fetching: each bright star should sit in the middle of its ring.

The site serves each image's `stars.bin` at `/images/<slug>/stars.bin`, and only images that have one get the 3D view.
The 3D view (`components/images/depth/`) draws with WebGL2 and no library, and browsers without WebGL2 don't offer it.
It is the one place the site draws in 3D, so its code loads only when a reader opens it.
It places the starless photograph, flat, at the object's distance, and each star along the line through its pixel, at its own distance, so the view from Earth shows every star where the photograph has it.
How brightly and widely a star is drawn was matched to the stars on the Rosette's photograph; a photograph processed very differently may need those numbers changed.
A star the reader comes closer to brightens by the true amount, not compressed as the photograph's stretch compresses the differences between stars, and it swells into a wide glow made from the light it has gained, so from Earth the stars still match the photograph.
The glow is sized in pixels of the screen, so it's as large on a phone as on a wide screen.
Because the view is as narrow as the photograph, most stars leave the stage before the reader comes much closer to them, so only the few the reader passes close by grow large.
A chosen star's ring goes around the part of its light that's bright enough to notice against the nebula, which is also the part a click or tap chooses it by, rather than its faint edge, which reaches much further.

A star the reader chooses is found by working out where each star is on the screen in the script, since WebGL can't say what was drawn where.
Its marks are drawn in an SVG over the canvas rather than in WebGL, so they stay the same size on the screen.
The panel that describes it takes room from the stage rather than covering it: it slides open under the stage on a phone or on a screen held upright, such as a tablet, and beside it on other screens.
As the stage gets smaller, the view moves sideways, as far as the photograph's edges allow, to keep the chosen star on the stage.

The script also saves more of Gaia's measurements of each star in `star-details.json`, in the same order as `stars.bin`: its Gaia DR3 number, parallax, how well its measurements fit a single star (RUWE), temperature and the kind of change in brightness Gaia found, if any.
Gaia fits each star's temperature with general models, and fits many O, B and A stars a second time with models made for hot stars.
Both fits are saved, except that the hot-star fit is left out for a star SIMBAD lists as type A5 or cooler, which it makes far too hot.
A fit's range is saved only when it's wider than a fifth of the temperature, since a narrower one doesn't change what the panel says.
For the stars SIMBAD lists, it adds their main name there, the kind of object SIMBAD lists them as, their spectral type and how many papers mention them.
A reader needs the details of only the stars they choose, so the site serves them in groups of 256 stars at `/images/<slug>/stars/<group>.json`, and the 3D view fetches a star's group when the reader points at or chooses it, so loading them doesn't slow down the page or the 3D view.

The panel's sentences are worked out from those measurements (`components/images/depth/star-description/`), so stars with the same measurements are always described the same way.
Its summary gives the kind of star SIMBAD lists it as, how far away it is, and at most one more sentence.
That sentence says how Gaia saw the star's brightness change, if it did.
Otherwise, for an O star, it says how hot the star's spectral type says it is, and for any other star, that it's hot, or may be, following the rules below.
A star SIMBAD lists in at least 10 papers is called by its name there instead of "this star", and one SIMBAD lists as a galaxy is described as one, unless Gaia measured a distance that puts it inside the Milky Way.
When the summary says an object isn't a star, or possibly isn't, because SIMBAD lists it as a galaxy or Gaia classifies it as a galaxy's bright center, it says nothing more about it, neither how its brightness changes nor how hot it is.

Gaia puts O stars far too cool, so when the summary gives the temperature from the spectral type, the details leave out Gaia's.
Otherwise, Gaia's temperature is given as one number only when it's known well enough: when Gaia's two fits agree, when there's only one and its range is narrow, or when the star is hot by both or SIMBAD lists it as type O or B, in which case the hot-star fit is taken.
The summary then calls the star hot if that number is at least 10,000 K.
The fits disagree when one is more than a third hotter than the other, often because dust in front of a hot star makes it look like a cooler one.
Then the details give both, saying they're two estimates that disagree, and the summary says the star may be hot but that the estimates disagree.
A star whose one fit has a wide range has that range in the details, and the summary calls it hot only if all of the range is.

Beside the stage, the star's details are always shown below the summary.
Under the stage, the panel has two heights: the summary alone, with the top of the details fading out below it, or the details too.
The reader drags or taps the bar at its top to move between them, or drags the bar down to close the panel.
Tapping the faded details below the summary also shows them.
Keyboard and screen reader users reach the details by moving into them, which makes the panel taller.
It stays as tall as it was when the reader chooses another star, and goes back to the summary alone when the reader closes it or drags, pinches or scrolls the view.
The details are grouped by where they come from: how well the distance is known, credited to Bailer-Jones et al.; what Gaia measured, with a link to the star in VizieR, credited to ESA/Gaia/DPAC; and, for a star SIMBAD lists, what SIMBAD lists, with a link to the star there, credited to SIMBAD.
Each credit links to its license, since Gaia's and SIMBAD's licenses ask for that wherever their data are shown.

The slider under the stage covers distance from Earth in even steps of light-years, while scrolling and the keys travel faster far from the photograph and slower near it.
Dragging moves stars a short way ahead of the reader as far as the pointer moves, and stops at the photograph's edges rather than stretching past them.
Pinching travels the same number of light-years each time the fingers spread twice as far apart, and the same distance back each time they come together by as much, so the whole way takes a dozen or two pinches in either direction.
Near the photograph, where that distance would make the photograph grow suddenly, each pinch travels less, so the photograph grows by the same modest amount each time.
After a quick drag or pinch, the view keeps moving at the speed the fingers left it and slows to a stop, as a flicked page does; touching it again stops it.
The slider stops as close as the reader can come, and the scale it sits on runs a little further, past a mark at the photograph's true distance, so the reader can see how far short of the photograph they stop.
A chosen star's range is drawn under the scale as it is over the photograph, faint behind it.

## Fonts

Fonts are downloaded from Fontsource when the site is built and served from the site itself, through Astro's Fonts API.
`astro.config.mjs` lists them; `Base.astro` adds each one to the page with `<Font>` and preloads the upright Latin EB Garamond only.

## Where common changes go

- **A new section page:** a file in `src/pages/` built on `IndexPage`, its link in the navigation in `SiteHeader.astro`, and its term in `docs/glossary.md`.
- **A new kind of entry:** a collection in `src/content.config.ts` with its frontmatter schema, a page for the list and one for each entry built on the shells, and its place in the archive.
- **A new kind of page that no shell fits:** a new shell in `src/layouts/` built on `Page`, and its sample on `design/[shell].astro`.
- **A new color or token:** `@theme` in `style.css`, and its swatch on the specimen page.
- **A new piece of generated art:** a component in `components/art/` that takes a seed, using `utils/random.ts`, and an example on the specimen page.
- **An icon on a control or a scale:** one Lucide icon at a time from `@lucide/astro/icons/<name>`, which draws it into the page as an SVG with no script.
  Icons are for controls and marks; an entry's mark is always its glyph.
- **A placeholder image:** the file in `src/assets/placeholders/` and a line in that folder's `CREDITS.md` with the source, author and license.
