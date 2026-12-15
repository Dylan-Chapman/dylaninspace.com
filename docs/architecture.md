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
                           details in groups (images/<slug>/stars/<group>.json), the sky the trip in from
                           the ground starts from (images/<slug>/sky.json), the sitemap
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
                           and what an entry's text can hold: figures and reference cards for
                           Wikipedia and Stanford Encyclopedia of Philosophy articles.
                           mdx-components.ts lists the ones an entry can use without importing them,
                           and the one that serves images written in Markdown at several widths
src/components/images/     the image card, an image's row in the list of images, the observation log
                           with where the photograph is in the sky, the note on how large the
                           photographed object is, the photograph drawn to scale beside the moon,
                           the photograph printed as a negative, the "Also in view" line and the
                           object labels on the photograph, the helpers both the viewer and the 3D
                           view use to measure where a pointer is, how far it can move and still
                           click, and how near it must come to choose something, and to place
                           objects' names on the screen, and, in the dev server, the note that
                           says where an Alt-clicked spot on the photograph is on the sky.
                           finder-chart/ holds the finder chart's two panels (the sky facing the
                           photograph and its close-up), the figure each sits in, the stars,
                           constellation lines and names they share, what highlights a name
                           together with the star or lines it names, the close-up's compass and
                           the first panel's hills.
                           viewer/ holds the viewer a photograph opens in: photo-viewer.ts connects
                           the rest, which read and write the viewer's address, keep the browser's
                           history in step with it, zoom and move the photograph with the pointer
                           and keys, load the full-size file, fit the viewer to a zoomed-in page,
                           show each view's hint until the reader has done what it lists, and
                           switch to the 3D view, which loads only when it's opened.
                           viewer-gestures.ts lists each view's gestures once, so its hint and
                           the Controls card word them alike.
                           depth/ holds the 3D view: depth-view.ts opens it and connects the rest,
                           which draw the photograph and stars, move the reader, follow the wheel,
                           pointer and keys, find and mark stars, and show the distance scale,
                           each part's markup in a component beside its script.
                           trip-view.ts works out how the trip in from the ground zooms and
                           turns, trip-fades.ts what it shows as it closes in, and
                           trip-drawing.ts draws its sky over the stage.
                           panel/ holds the panel that describes a chosen star or object, which
                           both of the viewer's views open.
                           depth/star-description/ writes the panel's sentences and details about a star,
                           one module for each thing it describes: a star's distance, temperature,
                           changes in brightness and what SIMBAD lists, then the summary and the
                           details that put them together
src/components/common/     small parts that any page uses: paper, the page heading, section labels,
                           an entry's details line, links with arrows, lists of details, notes, and the
                           line a list shows when it's empty
src/components/art/        generated art: glyphs, the paper's deckled edges, the horizon and its reeds,
                           the moon. Each is drawn from a seed or a date and imports only from utils.
                           The horizon, its reeds and the deckled edges are drawn in a module beside
                           their component (horizon.ts, reeds.ts, paper-edges.ts), so they can be tested.
                           glyph-explorer/ holds the glyph explorer's script and its list of forms
src/components/general/    the SEO head tags
src/utils/                 plain functions with no Astro imports: the seeded random numbers, the glyph
                           forms and the image files drawn from them, writing angles on the sky, how
                           large a photographed object is from its size on the sky and its distance
                           (object-size.ts), the other objects in a photograph and the galaxies
                           behind it, as "In the sky" words them and the viewer marks them
                           (other-objects.ts, galaxies-behind.ts), where their labels' rings and
                           names go (object-labels.ts), where SIMBAD and VizieR are served (archive-hosts.ts),
                           the moon's phase and the browser script that keeps today's moon current,
                           fetching reference card text and saving it in
                           node_modules/.cache/, the type of a link to another entry, and an image's
                           stars: where a plate solve puts a point of the sky on the photograph, and
                           writing and reading stars.bin, the shape of the star details, and
                           whether a star's name is one people would say aloud. sky/ works out
                           where a photograph is in the sky from its plate solve: sky-position.ts
                           writes the observation log's lines, best-seen.ts works out when and
                           where to look for it, finding.ts how to find it from a bright star,
                           horizon.ts where a point is from the ground, horizon-view.ts draws the
                           finder chart's view facing the photograph, trip-sky.ts the same view
                           with more sky around it for the trip in from the ground, finder-chart.ts its
                           close-up and close-up-names.ts the close-up's names, landmarks.ts lists the
                           stars and patterns people know, chart.ts holds what the panels share,
                           constellations.ts finds the constellation at a point from the IAU's
                           borders in constellation-boundaries.ts, and precession.ts moves
                           positions to the coordinates of 1875 that the borders use. Its JSON
                           files hold the bright stars and the constellations' figures,
                           fetched by scripts/fetch-sky-charts.ts and credited in
                           sky/CREDITS.md.
                           test-helpers.ts holds what tests in several folders share, such as laying
                           out a drawing's strokes for a snapshot; only tests import it
src/plugins/               Sätteri plugins for Markdown and MDX: turning footnotes into notes, and opening
                           links to other sites in a new tab
src/css/style.css          Tailwind, the theme tokens, the sky and paper surfaces, how paper is drawn, and
                           the site's own utilities (label, page-width, accent-rule)
src/assets/                images processed by astro:assets. Placeholders by other people go in
                           src/assets/placeholders/ with a CREDITS.md listing each file's source and
                           license. textures/ holds the textures of the sky and paper, used from
                           style.css: the sky's haze, drawn as SVG and saved as an image, a scanned
                           paper grain credited in its own CREDITS.md, and the grain images made from
                           it by scripts/make-grain.mjs
scripts/                   tools that aren't part of the site: make-grain.mjs makes the haze and grain
                           images for the sky and paper (npm run grain), fetch-stars.ts fetches an
                           image's stars from the Gaia catalog and SIMBAD (npm run stars),
                           fetch-catalog.ts fetches what catalogs say about an image's
                           photographed object, its size on the sky and its Sharpless name,
                           from SIMBAD or the Sharpless catalog, and about the other objects
                           the entry lists; it suggests more to list, and finds the galaxies far
                           behind the photographed object that show in the photograph, sized
                           from SDSS where SIMBAD lists no size (npm run catalog),
                           fetch-sky-charts.ts fetches the bright stars and the constellations'
                           figures for the finder chart (npm run sky-charts),
                           astro-beside-dev.ts runs the builds' Astro steps in a copy of the
                           project while the dev server is running, so they don't replace the
                           entries it shows in .astro/ (astro/ works out where the copy's build
                           goes), and check-samples.mjs checks that the sample draft stays out of
                           the built samples. shared/ holds what they share: asking the archives
                           and saving their answers, reading CSV and VizieR's tables, reading the
                           entry a script is run on, and stopping with a message. stars/ holds
                           fetch-stars.ts's parts: working out the patch of sky, the queries,
                           cleaning up SIMBAD's names and choosing the best of a star's other
                           names, turning the rows into stars, checking the plate solve, and the
                           contents of the files it saves. catalog/ holds fetch-catalog.ts's
                           queries and reading the size from their answers, finding the objects
                           in the photograph and the galaxies behind it, how clearly each shows,
                           and what a galaxy's redshift says about how long ago we see it and how
                           large it is
src/config.mjs             the site's title, URL, place and coordinates (also as numbers, for the
                           moon and the sky), and the site's glyph
src/content/               the entries and the site's own text, as Markdown and MDX: writing/ has a file
                           per piece, images/ a folder per image holding its index.mdx, photographs,
                           any star data (stars.bin and star-details.json), what catalogs say
                           about its photographed object and the others it lists (catalog.json)
                           and the galaxies behind them (behind.json), and
                           site/ the about page and the Lately passage. Each entry folder has a
                           _template.mdx to copy; files starting with an underscore are left out
samples/                   sample entries that use every page and feature, including a draft and a very
                           long title, built in place of the site's own entries by npm run build:samples,
                           which the GitHub workflow runs on every push. They are never part of the site
src/content.config.ts      the collections and the frontmatter each entry takes
src/entries.ts             reading the collections for pages: published entries newest first, their
                           links, glyphs, tags and reading times, where an image's stars are, and
                           the size of its photographed object on the sky. Drafts are shown by the
                           dev server only
design/                    reference material that is not built: the concept images and the Markdown
                           style guide
public/                    files served as they are
vitest.config.ts           runs the tests through the site's own Vite config, so they import as the
                           site does
knip.json                  the entry points Knip follows to find unused files, exports and packages:
                           the pages, the scripts and the sample entries
```

## Tests

A module's tests sit beside it as `<name>.test.ts`, such as `travel.test.ts` next to `travel.ts`.
Examples that several test files share go in a helper beside them, such as `star-description/test-helpers.ts`.
Helpers that tests in different folders share go in `utils/test-helpers.ts`, since every folder may import from `utils`.
Vitest runs them with `npm test`, and `npm run build` runs them too.
Astro builds only what pages import, so the tests never reach the built site.

The tests are for code that needs no browser, such as the math of the 3D view, the stars.bin layout and the rules that describe a star.
They state those rules as examples with realistic made-up values, so a test's name reads like the rule and a refactor can't change the rule without a test failing.
A test of a rule checks what was decided, such as which sentence the panel chose and the numbers in it, not the exact words, so rewording a sentence doesn't break the rules' tests.
The exact words are checked in one place, in inline snapshots; after rewording on purpose, `npx vitest run -u` updates them, and the diff shows what changed.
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
  The sheet holds the text after the heading, in a column centered under the heading, with its notes opening under the line, and, for astrophotography, where the photograph is in the sky and then the observation log under the text on the same sheet, then links to the newer and older image.
  The photograph opens in the viewer, and an image with star data also has a "View in 3D" bar under the photograph, inside its outline.
  What the viewer and its 3D view do is in [`viewer.md`](viewer.md).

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
- **A piece's text is styled globally.** Pieces are MDX, so their paragraphs, headings, links, quotations (shown as callouts) and figures are styled by `.piece-body` in `style.css` rather than inside a component.
  Notes are styled there too, but outside `.piece-body`, so a page written in Astro, such as the observation log, can use one.
  In a piece, `with-dropcap` gives the first paragraph a drop cap; an image's text, often only a few lines, has none.
- **Every palette color is always available** as a CSS variable (`@theme static`), so CSS and the specimen can use colors that no class uses yet.

## Generated art

Glyphs, the deckled edges and the horizon are drawn at build time from a seed with `utils/random.ts`, so a page's art is the same on every build.
A glyph's seed is its entry's slug.
Changing how an art component draws changes it on every page that uses it, so look over the specimen page before committing such a change.
Snapshot tests keep each glyph form at 16 pixels and at the home page's 384, the orbit, the horizon, each kind of reed and the deckled edges as they were drawn when the snapshot was taken, so a change that wasn't meant fails `npm test`.
After a deliberate change, `npx vitest run -u` updates the snapshots, and their diff shows which strokes changed.
The moon has no snapshot: it's drawn for a date rather than a seed, and `utils/moon.test.ts` states the rules for its shape.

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
What the reader can do in it, and why it behaves as it does, is in [`viewer.md`](viewer.md).

It needs the image's plate solve, which says where the photograph points on the sky and which the observation log also uses, the object's distance, as `distance` under `object` in the frontmatter, and its `depth` frontmatter, which gives the photograph with its stars removed and whether the object is another galaxy.
`npm run stars -- <the entry's folder>` asks the ESA Gaia Archive for every star inside the photograph and a little way past its edges, with the distances Bailer-Jones et al. worked out from Gaia's parallaxes, and saves them in the entry's folder as `stars.bin`.
The archive gives an anonymous query only a minute, so the script asks for the stars in the patch from Gaia's main table alone, then looks up their distances, how their brightness varies and their temperatures from Gaia's fit for hot stars, a thousand stars at a time.
It leaves out sources that probably aren't stars of our galaxy: any whose parallax is well below zero, a sign that Gaia's measurement failed, and, in front of another galaxy, faint ones that look spread out rather than like points, which are mostly pieces of that galaxy or galaxies further away.
It then asks SIMBAD which of those stars it lists, and what other names it lists them by.
The CDS in Strasbourg runs SIMBAD and VizieR, and Harvard and IDIA in South Africa keep copies of both; `utils/archive-hosts.ts` lists them in the order the scripts try them, and links on the page go to the first, so reordering that list moves fetching and links together when one goes down.
The answers are kept in `node_modules/.cache/archives/`, one for each query, so running the script again, or again after it fails partway, doesn't ask again.
Before saving, the script checks the plate solve by finding moderately bright stars on the photograph where it puts them.
It also measures how the photograph shows a star of magnitude 13, from the light that stars near that magnitude add to the starless photograph, so the 3D view can draw Gaia's stars as this photograph shows them.
On a photograph stretched so hard that most stars near magnitude 13 have white middles, as the Pinwheel's is, it measures fainter stars instead, a magnitude at a time, and scales their light up as the 3D view does, so a cut-off middle doesn't make every star look dimmer and wider than it is.

`stars.bin` holds how the photograph shows a star of magnitude 13, then, for each star from brightest to faintest, where it falls on the photograph in pixels, its distance and the range it probably lies in, in light-years, and its brightness and color as Gaia measured them.
`utils/stars.ts` writes and reads it, so the script and the browser share one definition of the layout; change the layout only there, and bump its version so old files are refused.
The star check at `/design/stars/<slug>` rings each star on the photograph, to look over after fetching: each bright star should sit in the middle of its ring.

The script also saves more of Gaia's measurements of each star in `star-details.json`, in the same order as `stars.bin`: its Gaia DR3 number, parallax, how well its measurements fit a single star (RUWE), its temperature from Gaia's general fit and from its fit for hot stars, and the kind of change in brightness Gaia found, if any.
For the stars SIMBAD lists, it adds their main name there, the best of their other names when no one would say the main name, the kind of object SIMBAD lists them as, their spectral type and how many papers mention them.
`StarDetails` in `utils/stars.ts` says what each value holds and when it's left out, and `scripts/stars/build-stars.ts` says why some are left out.

The site serves each image's `stars.bin` at `/images/<slug>/stars.bin`, and only images that have one get the 3D view.
A reader needs the details of only the stars they choose, so the site serves them in groups of 256 stars at `/images/<slug>/stars/<group>.json`, and the 3D view fetches a star's group when the reader points at or chooses it, so loading them doesn't slow down the page or the 3D view.

The 3D view (`components/images/depth/`) draws with WebGL2 and no library.
It is the one place the site draws in 3D, so its code loads only when a reader opens it.
The panel's sentences about a star are worked out in `components/images/depth/star-description/`, one module for each thing they describe.

## Object sizes

An astrophotography image's "In the sky" section says how large the photographed object is, from the angle a catalog gives it on the sky and the object's `distance`.
Everything about the photographed object goes under `object` in the frontmatter, and it's named there in `simbad` as SIMBAD knows it, such as `M 101` or `NAME Rosette Nebula`; SIMBAD reads the name as its search box would, so `NGC 1499` finds `NGC  1499`.
`npm run catalog -- <the entry's folder>` asks SIMBAD for the object's size, and the paper it comes from, through the same archive code and saved answers as the star script.
SIMBAD lists no size for most large nebulae, such as the Rosette and the California, so for an object with a Sharpless name the script asks VizieR for the Sharpless catalog's widest extent instead, trying VizieR's mirrors when its own service is down.
It saves what it finds in the entry's folder as `catalog.json`, under the name it was asked for, in arcminutes as the catalog lists it, with the paper that measured it, SIMBAD's main name for the object to link to its page, and its number in the Sharpless catalog when it has one.
The page adds that Sharpless name after the `names` under `object` in `index.mdx`, unless they already include the cloud, so the script never edits the entry; the other names stay as typed, since SIMBAD doesn't list Caldwell numbers.
The entry can also list other objects in the photograph under `others` in `object`, each with its `simbad` name and its kind as the page should write it.
For each of them the script saves the same size, where SIMBAD puts it on the sky and the angle of its longest extent, and its distance: the middle of the distances SIMBAD lists measurements of, and how many there are.
It rewrites the whole file from the entry's list each time, so an object taken off the list leaves the file too.
It then asks SIMBAD what else in the photograph's frame has a Messier, NGC, IC, UGC or Sharpless name and is at least an arcminute across, and prints those the entry leaves out, largest first, as suggestions.
`utils/other-objects.ts` turns them into the "Also in view" line and into what the viewer needs to outline and describe each object, when the page is built.
`ObjectLabels.astro` draws their labels over a photograph, both on the page and in the viewer, and `ObjectName.astro` draws one name, which the 3D view's marks use too; `utils/object-labels.ts` decides where each name goes, so no name covers another.
The page works out light-years from the size when it's built, in `utils/object-size.ts`, so changing the distance needs no new fetch; a `catalog.json` without the object's `simbad` name stops the build until the script is run again.

## Fonts

Fonts are downloaded from Fontsource when the site is built and served from the site itself, through Astro's Fonts API.
`astro.config.mjs` lists them; `Base.astro` adds each one to the page with `<Font>` and preloads the upright Latin EB Garamond only.

## Where common changes go

- **A new section page:** a file in `src/pages/` built on `IndexPage`, its link in the navigation in `SiteHeader.astro`, and its term in `docs/glossary.md`.
- **A new kind of entry:** a collection in `src/content.config.ts` with its frontmatter schema, a page for the list and one for each entry built on the shells, and its place in the archive.
- **A new kind of page that no shell fits:** a new shell in `src/layouts/` built on `Page`, and its sample on `design/[shell].astro`.
- **A new color or token:** `@theme` in `style.css`, and its swatch on the specimen page.
- **A new piece of generated art:** a component in `components/art/` that takes a seed, using `utils/random.ts`, its drawing in a module beside it with a snapshot test, and an example on the specimen page.
- **An icon on a control or a scale:** one Lucide icon at a time from `@lucide/astro/icons/<name>`, which draws it into the page as an SVG with no script.
  Icons are for controls and marks; an entry's mark is always its glyph.
- **A placeholder image:** the file in `src/assets/placeholders/` and a line in that folder's `CREDITS.md` with the source, author and license.
