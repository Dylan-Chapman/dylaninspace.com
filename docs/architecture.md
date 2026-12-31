# Architecture

How the code is arranged and which rules keep it that way.
What the site has and why is in [`spec.md`](spec.md), how the viewer and its views behave is in [`viewer.md`](viewer.md), and the words it uses are in [`glossary.md`](glossary.md).

The site is static: Astro builds every page to HTML at build time, and the browser runs only small scripts that a page can't work without, such as updating the moon phase.
Notes open without a script.

## Folders

```text
src/pages/                 one file per route: the home page, writing/, photography/ and recordings/ (each a
                           list and a page per entry), the archive and the 404 page, and files made when
                           the site is built: the favicons, the share images, a recording's audio,
                           spectrogram and still landscapes, the skies behind recordings' landscapes,
                           an image's stars and star details for its 3D view, the sky the trip in from
                           the ground starts from, the sitemap and robots.txt. The design specimen, the
                           page shells with sample content, the star check and the glyph explorer are
                           built only by the dev server (npm run dev → /design, /design/home,
                           /design/stars/<slug>, /glyphs/explore)
src/layouts/               Base.astro is the HTML document: head, fonts, SEO tags and page transitions.
                           Page.astro puts the header, a page's heading, what it holds and the footer on
                           the sky. The page shells build on Page: HomePage, IndexPage (a section page, the
                           archive or the 404 page), PiecePage, ImagePage and RecordingPage
src/components/site/       the header and footer that every page shares
src/components/home/       parts used only on the home page: the dusk sky with its hills, and the
                           "Lately" passage
src/components/entries/    lists of entries: the list of pieces with their tags and dates, the
                           archive with a sheet of paper for each year, and at the end of an entry, the
                           related entries and the links to the newer and older one
src/components/pieces/     a piece's article (its header and the column its text and notes sit in),
                           and what an entry's text can hold: figures and reference cards.
                           mdx-components.ts lists the ones an entry can use without importing them
src/components/images/     an image's page: the image card, the list of images (the newest image, then
                           the grid of the older ones and its tiles), "In the sky" and
                           the observation log.
                           finder-chart/ holds the finder chart's two panels and what they share.
                           viewer/ holds the viewer a photograph opens in, and switches to the 3D
                           view, which loads only when it's opened. photo-journey.ts works out how
                           close the photograph goes to something worth finding, and how long it takes.
                           depth/ holds the 3D view, including the trip in from the ground, with each
                           part's markup in a component beside its script. flight.ts works out where
                           the reader flies to see something worth finding.
                           panel/ holds the panel that describes a chosen star or object.
                           pick-guide.ts goes through what's worth finding, for either view.
                           side-view/ holds the viewer's side view, which the reader can turn.
                           shared/ holds what more than one of these folders uses: the viewer's
                           address and hints, the way from one look at the photograph to another, the
                           numbering and finding of what the reader can choose, rings and names, the
                           stars and how they're drawn, and star-description/, which writes the
                           panel's sentences and details about a star, one module for
                           each thing it describes. kinds.ts holds all the wording for each kind of
                           star, and summary.ts puts the sentences in order and leaves out what
                           another one already says
src/components/recordings/ the list of recordings, a recording's still preview, the viewer it opens in
                           with the player, and its moments. landscape/ holds the recording drawn in 3D,
                           whose code loads once the page has, and the still drawing for the preview and
                           the list.
                           moment-picker/ is the dev server's tool for marking moments, and
                           damping-card/ the one for turning down sounds such as a distant highway
src/components/common/     small parts that any page uses: paper, the page heading, section labels,
                           an entry's details line, links with arrows, lists of details, notes, a
                           card that opens from a button, and the line a list shows when it's empty.
                           viewer/ holds what the photographs' and the recordings' viewers share:
                           the dialog and its bar, its cards and buttons, opening and closing it in
                           step with the page's address, telling its keys from the browser's, and
                           remembering which of its hints the reader has followed
src/components/art/        generated art: glyphs, the paper's deckled edges, the horizon and its reeds,
                           the moon. Each is drawn from a seed or a date and imports only from utils,
                           with its drawing in a module beside the component, so it can be tested.
                           glyph-explorer/ holds the glyph explorer's script and its list of forms
src/components/general/    the SEO head tags
src/utils/                 plain functions with no Astro imports: seeded random numbers, glyph forms,
                           the moon's phase, reference card text, the sizes and distances of
                           photographed objects and the others in view, the outline around several
                           of them, where labels go, where the archives are served, reading and
                           writing an image's star data, and the names of the files a recording's
                           spectrogram is saved in.
                           sky/ works out where a photograph is in the sky from its plate solve,
                           how to find it, and the finder chart's views; its JSON files hold the
                           bright stars and the constellations' figures, fetched by
                           scripts/fetch-sky-charts.ts and credited in sky/CREDITS.md.
                           test-helpers.ts holds what tests in several folders share; only tests
                           import it
src/plugins/               Sätteri plugins for Markdown and MDX: turning footnotes into notes, and opening
                           links to other sites in a new tab. saving-label-choices.ts is a Vite plugin
                           that saves what's chosen about an image's labels in the dev server's viewer
src/css/style.css          Tailwind, the theme tokens, the sky and paper surfaces, how paper is drawn, and
                           the site's own utilities (label, page-width, accent-rule)
src/assets/                images processed by astro:assets. Placeholders by other people go in
                           src/assets/placeholders/ with a CREDITS.md listing each file's source and
                           license. textures/ holds the sky's haze and the scanned paper grain, with
                           the images made from them by npm run grain
scripts/                   tools that aren't part of the site: make-grain.mjs (npm run grain),
                           fetch-stars.ts (npm run stars), fetch-catalog.ts (npm run catalog),
                           fetch-sky-charts.ts (npm run sky-charts), make-recording.ts (npm run
                           recording), make-sample-recordings.ts (npm run sample-recordings), which
                           makes the sample recordings' sounds, check-samples.mjs, which checks the
                           Pinwheel's Wikipedia link and that the draft stays out of the samples, and
                           check-comments.ts, which finds lines of wrapped comments wider than Prettier
                           wraps code.
                           shared/ holds what they share, such as asking the archives and saving their
                           answers; stars/ and catalog/ hold the parts of the two fetching scripts, grain/
                           the part of make-grain.mjs that makes the sky's haze repeat without a line,
                           recording/ how the two recording scripts draw a spectrogram, and comments/ the part of
                           check-comments.ts that finds the lines
src/config.mjs             the site's title, URL, place, latitude and longitude (for the moon and the
                           sky), and the site's glyph
src/content/               the entries and the site's own text, as Markdown and MDX: writing/ has a file per
                           piece, images/ a folder per image in Photography, holding its index.mdx,
                           photographs, what the scripts fetched for it and labels.json, what's chosen about
                           its labels in the dev server's viewer, recordings/ a folder per recording, holding
                           its index.mdx, audio file and spectrogram, and site/ the Lately passage, when
                           there is one. Each entry folder has a _template.mdx to copy; files starting with
                           an underscore are left out
samples/                   sample entries that use every page and feature, including a draft and a very
                           long title, built in place of the site's own entries by npm run build:samples,
                           which the GitHub workflow runs on every push. They are never part of the site
src/content.config.ts      the collections and the frontmatter each entry takes
src/damping-schema.ts      the rules for a recording's damping, which the script that applies it checks too
src/entries.ts             reading the collections for pages: published entries newest first, their
                           links, related entries, glyphs, tags and reading times. Drafts are shown by
                           the dev server only
src/astronomy.ts           what an astrophotography image's page shows from the files the scripts
                           saved in its folder: its star data, its object sizes and the layers of its
                           side view
src/recording-files.ts     what a recording's page plays and draws, from the files in its folder,
                           and how loud its sounds are, for the still landscape
design/                    reference material that is not built: the concept images and the Markdown
                           style guide
public/                    files served as they are
fetched/                   what the scripts and the build fetch from other sites: archives/ holds the
                           archives' answers and references/ the reference cards' articles. It is
                           never committed, and it's kept outside node_modules/ so that reinstalling
                           the packages doesn't delete it. Back it up: when an archive is down, it
                           holds the only copy of what that archive sent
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
pages  →  layouts  →  site, general  →  home, entries, pieces, images, recordings  →  common  →  art  →  utils
```

Each name between `layouts` and `utils` is a folder in `components/`.
Folders listed together don't import from each other.
`src/entries.ts`, `src/astronomy.ts` and `src/recording-files.ts` are used by pages only, except that the header reads the entries to leave Recordings out of the navigation while there are none.
Inside `components/images/`, the same rule goes for the folders the viewer is made of:

```text
viewer  →  depth, side-view  →  panel  →  shared
```

`utils` imports nothing else from the site and nothing from Astro, and it reaches its other folders with `@/utils/` rather than `../`.
The lint checks all of these rules, so a new folder or a change to the order goes in `oxlint.config.ts` as well as here.
Files that a browser script imports, such as `moon.ts`, must not import Node modules either; the reference card helpers read and write their cache with Node, and glyph images are drawn with sharp, so they run only at build time.
Art components import only from `utils`, so they can be used on any surface and on any page.

## Page shells

Every page is built on one of five shells in `src/layouts/`, so pages share the same edges and spacing and a new page only supplies its content:

- `HomePage`: the introduction and the site's glyph on the dusk sky, then the content, which overlaps the hills.
- `IndexPage`: a heading on the sky, then a list, for a section page or the archive, or links elsewhere for the 404 page.
- `PiecePage`: the piece's sheet of paper, with its heading on the paper, then any related entries and links to the newer and older piece and to all writing.
  The menu above links to each section, so pages don't start with a link back to theirs.
- `ImagePage`: the photograph on the sky, as large as fits on the first screen, then a sheet of paper with the heading, the text and, for astrophotography, "In the sky" and the observation log.
  The photograph leaves room for the first line of the title, so the title is never cut in half by the bottom of the screen.
  What the viewer and its 3D view do is in [`viewer.md`](viewer.md).
- `RecordingPage`: a still preview of the recording on the sky, which opens the viewer, then a sheet of paper with the heading, the text, the moments and how it was recorded.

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
  The sky and the paper have the same scanned grain, so they look like one paper stock in two colors.
  The grain is not blended in the browser, because Firefox redoes blends on every frame while a page scrolls: `npm run grain` works out how the scanned grain looks over the sky and over the paper and saves each as a transparent image.
  The sky's haze is drawn by noise filters in `sky.svg`, but the page shows `sky.webp`, which the same command saves from it: phones take several seconds to draw the filters again after every zoom.
  It also saves `sky-neutral.webp`, the same haze in gray, for the gray sky of the Photography section.
  The deckled edge is a CSS mask drawn once in every page's head, and each piece of paper starts it at a different point from its seed, so neighbors differ.
  Nothing here is redrawn while scrolling, and a tall sheet costs no more than a short card.
  A piece's callouts are drawn the same way from CSS, since they come from Markdown.
- **Repeated class strings become components.** When the same group of classes appears in two places, it becomes a component or an `@utility`.
  `page-width` sets every page's content width and side padding, `reading-width` the widest a column of running text gets, `label` the small mono text, `caption` the mono text under a figure, and `accent-rule` the short line under a title.
- **Shared parts over hand-built ones.** Text that someone writes and a label shows, such as a tag or a filter's name, goes through `LabelText`, which keeps Greek letters out of the capitals so "Hα" doesn't read as "HA".
  An entry's kind, date and length go through `Details`, links such as "All writing →" and "← All photographs" through `ArrowLink`, label-and-value lists through `DetailList`, and every heading over part of a page through `SectionLabel`, which always ends in a rule.
  Paper has its own padding; a padding class on it replaces that, and `p-0` removes it when a link inside should fill the paper.
- **A piece's text is styled globally.** Pieces are MDX, so their paragraphs, headings, links, quotations (shown as callouts) and figures are styled by `.piece-body` in `style.css` rather than inside a component.
  Notes are styled there too, but outside `.piece-body`, so a page written in Astro, such as the observation log, can use one.
  In a piece, `with-dropcap` gives the first paragraph a drop cap; an image's text, often only a few lines, has none.
- **Every palette color is always available** as a CSS variable (`@theme static`), so CSS and the specimen can use colors that no class uses yet.

## Generated art

Glyphs, the deckled edges and the horizon are drawn at build time from a seed with `utils/random.ts`, so a page's art is the same on every build.
A glyph's seed is its entry's slug.
Changing how an art component draws changes it on every page that uses it, so look over the specimen page before committing such a change.
Snapshot tests keep each glyph form, the horizon, the reeds and the deckled edges as they were drawn when the snapshot was taken, so a change that wasn't meant fails `npm test`.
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

It needs the image's plate solve, the object's distance, as `distance` under `object` in the frontmatter, and its `depth` frontmatter, which gives the photograph with its stars removed and whether the object is another galaxy.
`npm run stars -- <the entry's folder>` asks the ESA Gaia Archive for every star inside the photograph and a little way past its edges, with the distances Bailer-Jones et al. worked out from Gaia's parallaxes, and saves them in the entry's folder as `stars.bin`.
To avoid timeouts, the script finds stars in Gaia's main table first, then looks up their measurements in batches.
It leaves out sources that probably aren't stars of our galaxy: any whose parallax is well below zero, a sign that Gaia's measurement failed, and, in front of another galaxy, faint ones that look spread out rather than like points, which are mostly pieces of that galaxy or galaxies farther away.
It also leaves out sources with no measurable parallax or motion that Gaia finds are probably quasars: anywhere, when Gaia also says the source varies like one, and in front of another galaxy, when Gaia is nearly certain, since the rest there are mostly bright stars of that galaxy.
Near the Milky Way, Gaia takes some real stars for quasars, so one with only a single sign stays, and its panel says it may be a galaxy's bright center.
A photograph with hundreds of thousands of stars can set `faintest-star` under `depth`, the faintest Gaia magnitude to save, so its files load sooner.
The script still saves fainter stars that SIMBAD or Wikipedia names, and those around an object with a trip in 3D, since that trip comes much closer to them.
It then asks SIMBAD which of those stars it lists, and what other names it lists them by.
It leaves out galaxies and their bright centers, including quasars, unless SIMBAD marks the identification as uncertain or Gaia measures a parallax at least three times its uncertainty.
The CDS in Strasbourg runs SIMBAD and VizieR, and others keep copies of both; `utils/archive-hosts.ts` lists them in the order the scripts try them, and links on the page go to the first, so reordering that list moves fetching and links together when one goes down.
The answers are kept in `fetched/archives/`, one for each query, so running the script again, or again after it fails partway, doesn't ask again.
Before saving, the script checks the plate solve by finding moderately bright stars on the photograph where it puts them.
It also measures how bright and wide the photograph shows a star, from the light that stars add to the starless photograph, so the 3D view can draw Gaia's stars as this photograph shows them; on a photograph stretched so hard that bright stars have white middles, it measures fainter ones instead.

The starless photograph loses other points of light with our galaxy's stars: quasars, other bright centers of galaxies and, when the photographed object is a galaxy, its own brightest stars.
The script saves the ones whose light is missing as `distant-lights.json`, and the 3D view draws them back on the photograph.

`utils/stars.ts` writes and reads `stars.bin`, so the script and the browser share one definition of the layout; change the layout only there, and bump its version so old files are refused.
When the image has `star-details.json`, the star check links to `/design/stars/<slug>.txt`, where the dev server groups summaries by the combination of observations.
The star check at `/design/stars/<slug>` rings each star on the photograph, to look over after fetching: each bright star should sit in the middle of its ring.
The script finds each star's companions in the Washington Double Star Catalog, from VizieR, by matching the catalog's pairs with Gaia's stars.
It finds their confirmed planets, and the possible ones that TESS saw dim their stars, in the NASA Exoplanet Archive, and the possible ones that make their stars wobble in Gaia DR4.
The script [checks Gaia's estimates](stellar-measurements.md) against other Gaia releases and the StarHorse catalog from VizieR before saving comparisons with the Sun.
The script also saves more of what Gaia and SIMBAD say about each star in `star-details.json`, in the same order as `stars.bin`, including the name the panel calls it by.

The site serves each image's `stars.bin`, and only images that have one get the 3D view.
A reader needs the details of only the stars they choose, so the site serves them in groups of 1,024, and the 3D view fetches a star's group when the reader points at or chooses it, so loading them doesn't slow down the page or the 3D view.

The 3D view (`components/images/depth/`) draws with WebGL2 and no library.
Its code loads only when a reader opens it.

## Spectrograms

`npm run recording -- <the WAV> <the recording's name> --from 3:00 --to 4:30` makes a recording's files from that part of the recorder's WAV, or from all of it without the times.
For a new recording, it also makes the entry's folder in `src/content/recordings/` and a draft `index.mdx` to fill in; one that exists is never changed.
A folder in place of the name, such as `samples/recordings/creek`, puts the entry there instead.
It saves the compressed copy the site plays, and draws the spectrogram as `spectrogram.webp`, with the recording's length in `spectrogram.json`.
The spectrogram comes from the WAV, since compression removes some of the highest and quietest sounds.
The script needs ffmpeg installed; building the site needs only the saved files.
The math is in `scripts/recording/`: `power-spectrum.ts` finds the strength of each frequency in a short stretch of sound, `spectrogram.ts` does that across the recording, and `loudness.ts` turns those strengths into loudness from 0 to 1.
The loudest sounds above 300 Hz set where 1 is, since wind across a microphone rumbles below that and can be much louder than everything else.
`src/utils/frequency-scale.ts` spaces frequencies about as far apart as they sound, for both the script and the landscape's frequency handles.
The loudness is the image's opacity, and the page fills it with its text color, so it shows as light on the sky.
The image has 100 columns for each second, finer than the landscape, and the build makes a small copy for the drawing of the whole recording.
The landscape in `src/components/recordings/landscape/` reads its heights from the same image.

The page shows a still landscape, an image `still-landscape.ts` draws when the site is built, in one shape for wide screens and one for screens held upright.
It's about twice as many pixels across as the page is wide, so it stays sharp on high-density screens.
It does without WebGL what the moving landscape's shaders do, so opening the viewer shows the same drawing: `still-surface.ts` finds which sound shows at each pixel, and `still-landscape.ts` lights it.
For a recording with a sky, it also fills the landscape's dark parts, so no star shows through them.
A change to how the light is worked out has to be made both there and in `shaders.ts`; the numbers themselves are shared.
`lit-landscape.ts` draws it in the light of the recording's sky, and `landscape-picture.ts` makes the page's image from that.
`framed-landscape.ts` makes the small picture for the list of recordings, with the sky drawn into it, so the list doesn't load the full-size skies.
It enlarges a piece of the night sky that the Milky Way crosses, since the stars would be too small to see there.
Drawing these takes many seconds in the dev server, so there `src/utils/remembered.ts` keeps each finished picture in memory, and each sky's too, until the code that draws it changes or the server stops.
The build makes each picture only once anyway, so it remembers only the skies in the list's pictures, which several recordings can share.

`recording-viewer.ts` shows what an address asks for and holds what the reader has chosen, `opened-from-page.ts` opens it from the preview, the moments and the links in the text, `player.ts` runs the controls, `timeline.ts` moves through the recording, `volume.ts` sets how loud it plays, and `viewer-address.ts` changes the page's address once the reader pauses.
They load with the page, and so does the sound's filter, since a browser may let sound start only within the reader's tap.
The moving landscape's code loads once the page has, and `play-once-ready.ts` makes the sound wait a moment for its first frame.
It draws with WebGL2 and no library, one file for each job:

- `landscape-files.ts` loads its code and the spectrogram, so they're ready when the reader presses play.
- `landscape.ts` starts it and puts the rest together, frame by frame.
- `loudness.ts` reads the spectrogram and works out the loudest sound around each column of time, so no short sound falls between two columns.
- `look.ts` holds the numbers to adjust for how it looks, such as how bright quiet sounds are and how wide the outlines, for the moving landscape and the still one.
- `sound-grid.ts` readies the loudness for drawing, and `smoothing.ts` rounds it and finds how loud it is around each sound.
- `surface.ts` says how high a sound stands, and `shading.ts` holds the fixed parts of the light on it.
- `renderer.ts` draws the landscape with the shaders in `shaders.ts`, and `camera.ts` holds the views and fits the landscape to the screen.
- `depth-texture.ts` draws how far away everything is, which the shaders use to find the edges of the ridges; `depth-scale.ts` turns those depths into distances, and `outline-width.ts` narrows the outlines on small screens.
- `rise.ts` sets how sounds rise from the ground at the front edge and at a whole recording's start, and how far through its rise a new sound is heard.
- `smooth-clock.ts` follows the time being heard evenly, since the browser's own count of it stands still in some frames and jumps in others.
- `night-sky.ts`, `dusk-sky.ts` and `mist-sky.ts` draw the skies behind it, with stars that `stars.ts` scatters, and `SkyPicture.astro` shows one in the viewer and behind the preview.
  `light.ts` holds the colors each sky lights the landscape with, and `sky-pictures.ts` lists how to draw each one.
  To add a sky, name it in `src/utils/recording-skies.ts`, and the type check points to what else it needs.
  The build makes a picture of each, since Firefox draws their many shapes again in many frames and can't keep up with a drag.
- `time-shown.ts` finds which stretch of the recording it shows, from the whole down to the last few seconds played.
- `glide.ts` turns it smoothly from one view to another, and `spring.ts` closes it in and zooms it out.
- `room-to-turn.ts` pulls the view back as the reader turns the landscape, so its corners stay on the screen, and moves it closer again once they let go.
- `view-choice.ts` turns it by its buttons, by dragging and with the arrow keys, and `whole-switch.ts` switches between the whole recording and the last few seconds.
- `landscape-hint.ts` leaves out of the hint under the landscape what the reader has done, and puts it away once nothing is left.
- `names.ts` puts the moments' names in the sky with lines down to their sounds, whose tops `loudest-near.ts` finds.
  `standing-names.ts` places names over their sounds, and `stacked-names.ts` keeps them apart.
- `frequency-handles.ts` places the two handles and follows the reader's drags, `frequency-range.ts` holds the rules for the range between them, and `frequency-filter.ts` filters the sound to that range with the browser's Web Audio.
- `recording-address.ts` reads and writes the page's address, and `recording-link.ts` checks the links in a recording's text.

`spectrogram.json` also keeps a fingerprint of the audio file, so a recording whose audio changed since, or whose spectrogram was never drawn, stops the build.
Recorders and phones can write details inside a file, such as the exact place, so the script copies none of them to the file the site plays.

An entry's `damping` lists patches of time and frequency to turn down.
`npm run recording` applies them to the WAV before it makes the audio and the spectrogram, and never changes the WAV itself.
`src/utils/damping.ts` says how far each place is turned down, and `damped-sound.ts` does it, leaving everything outside the patches exactly as it was.
`spectrogram.json` keeps the patches that were applied, and the build stops if the entry's are different.
In the dev server, `components/recordings/damping-card/` draws the patches on the spectrogram and plays the result, using the same code in a worker.
It starts from the compressed copy and undoes the damping already in it, so what it plays is very close to what the script will make, but not identical.

An entry gives each moment as the time and frequency where its sound is loudest.
In the dev server, `components/recordings/moment-picker/` finds them on the landscape and gives the lines to paste.
It, the damping card and the photographs' outline editor share their card, in `components/common/viewer/dev/`: its switch, the lines to copy, and remembering how it was left.
`npm run build:samples` checks that neither reaches the built site.

## Object sizes

An astrophotography image's "In the sky" section says how large the photographed object is, from the angle a catalog gives it on the sky and the object's `distance`.
Everything about the photographed object goes under `object` in the frontmatter, and it's named there in `simbad` as SIMBAD knows it, such as `M 101` or `NAME Rosette Nebula`.
`npm run catalog -- <the entry's folder>` asks SIMBAD for the object's size through the same archive code and saved answers as the star script.
SIMBAD lists no size for most large nebulae, such as the Rosette and the California, so for an object with a Sharpless name the script asks VizieR for the Sharpless catalog's widest extent instead.
SIMBAD keeps some clouds in records apart from the objects they belong to, such as Sh2-229 apart from IC 405, so an entry can give the number itself with `sharpless: 229` beside the object's `simbad` name.
It saves what it finds in the entry's folder as `catalog.json`.
The page adds the Sharpless name after the `names` under `object` in `index.mdx`, unless they already include the cloud, so the script never edits the entry; the other names stay as typed, since SIMBAD doesn't list Caldwell numbers.
The entry can also list other objects in the photograph under `others` in `object`, each with its `simbad` name and its kind as the page should write it.
One that people know better by another name, such as IC 410 as the Tadpoles Nebula, gives it in `name`, which the page and the viewer show in place of the catalog name.
For each of them the script saves the same size, where SIMBAD puts it on the sky and its distance: the middle of the distances SIMBAD lists measurements of.
That middle can lag behind newer measurements, such as Gaia's distances to clusters, so an entry can give an object its own `distance`, which "In the sky", the viewer and the side view all use instead.
It rewrites the whole file from the entry's list each time, so an object taken off the list leaves the file too.
It then prints the larger named objects in the photograph's frame that the entry leaves out, as suggestions, and finds the galaxies and quasars far behind the photographed object.
`scripts/catalog/quasars.ts` picks out the quasars by the Million Quasars catalog on VizieR, and asks Gaia for their parallaxes, to leave out any that are stars.
Both scripts ask Wikidata for English Wikipedia articles by SIMBAD name and catalog number, including the galaxies and quasars behind the photographed object.
The star script also checks Gaia numbers against a single list of articles it saves for use across photographs.
When the matches agree, the script saves the title as `wikipedia` with the object's other details, so neither the build nor the reader's browser needs to ask Wikidata.
The page works out light-years from the size when it's built, so changing the distance needs no new fetch; a `catalog.json` without the object's `simbad` name stops the build until the script is run again.

## Measured pixels

An image's plate solve and the outlines its entry gives are in the pixels of the photograph they were measured on.
`NAXIS1` and `NAXIS2` under `plate-solve` give that photograph's width and height, so a larger or smaller copy can be uploaded later without measuring again.
The schema requires them, since without them a resized copy would move the labels, outlines and finder chart without any error.
When `entries.ts` reads the images, `utils/measured-pixels.ts` scales the solve and the outlines to the photograph file's size, so everything else on the site counts in the file's pixels.
A copy of another shape stops the build, since it was cropped and needs measuring again.
`stars.bin` places stars in the file's pixels too, and saves the size of the file they were placed on, so after uploading a copy of another size, run `npm run stars` again; the build stops until then.

In the dev server, the viewer's outline editor (`components/images/viewer/outline-editor.ts`) turns the file's pixels back into measured ones for the line it gives to paste.
The image page passes it the outlines only in the dev server, and `npm run build:samples` checks that none of it, or of the sky lookup in `shared/sky-lookup.ts`, reaches the built site.

## The side view

What the side view shows and how the reader turns it is in [`viewer.md`](viewer.md).

An image's front matter adds a side view to its viewer with `side-view`, which gives its `alt`.
Its `turn` sets how many degrees to the side it opens at, and its `hide-stars` opens it with the stars hidden.
It needs the image's plate solve and its object's `distance`, and an image without them stops the build; the stars come from `stars.bin` when the image has one.
Each object's place on the photograph is its catalog outline from the `catalog.json` that `npm run catalog` fetches, unless the entry gives an `outline`, which it should when the catalog's size is missing or wrong.
The viewer's labels and 3D view outline the other objects the same way.
Each of the entry's `others` is placed at its own `distance` when it gives one, and otherwise at the middle of SIMBAD's distances; an object with neither an outline nor a distance is left out.
An entry leaves out one that's part of another it lists with `hide-in-side-view`.
An entry gives an object a 3D trip of its own with `trip-in-3d`; `depth/object-trip.ts` lists the objects whose distance the 3D view can set the photograph at, `depth/trip-choice.ts` works out which one the reader is headed to, and the side view's prints link to each.
`utils/depth-layers.ts` collects the layers: the objects, the galaxies and quasars behind at the distance their light has traveled, and the stars under magnitude 16 at Gaia's distances.
`utils/depth-scale.ts` chooses the axis, `side-view/side-caption.ts` writes the caption that says how to read it, and `side-view/turned-view.ts` places the photograph's pixels on each layer as seen from the side.
`side-view/side-data.ts` works out what the drawing shows, when the site is built, and sends it to the page.
The side view's script loads the first time it's opened, through `viewer/side-switch.ts`, which also says when it's loading or didn't load.
`side-view/side-drawing.ts` draws it in the page from a given turn, with `side-view/side-axis.ts` drawing the axis and its numbers and `side-view/side-names.ts` placing the names.
The build gives the drawing's SVG with its parts empty, which the page fills in, and each object cut out of the photograph by `side-view/cut-out.ts` as a small image whose edge fades out around its outline and at the photograph's edges.
`side-view/side-images.ts` makes these images, which the build writes beside the page in `side/`, and the page loads them only once the side view is first opened, so readers who never open it don't download them.
When the reader turns it, `side-view/side-turn.ts` moves the layers and draws the lines, rings, axis and names again, `side-view/name-fades.ts` fades the names in and out as they move, and `side-view/side-stars.ts` draws the stars with WebGL2 from `side-stars.bin`, which the build writes beside each image with a side view and star data, and which the page loads only once the stars are shown.
`side-view/gestures.ts` follows the reader's drags and flicks, `side-view/wheel.ts` works out how far a drag turns the upright drawing, and `side-view/pinch-zoom.ts` enlarges it while it's pinched.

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
