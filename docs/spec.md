# Site Specification

**Status:** Redesign in progress on the `redesign` branch. Nothing is deployed yet. The old site is kept at the git tag `archive/blog-v1`.  
**Design principle:** A quiet place to read Dylan's writing and look at Dylan's photographs, with the smallest site that does so.

## 1. Context

The old site was organized as a blog with posts, notes and series. That shape no longer fit how Dylan wants to present
ideas, so its content and design were removed, and the site starts again with a small set of sections and a
new look. The concept images in `design/concepts/` were made with an image generator while exploring ideas; some
parts of them are kept and others are deliberately dropped (§4).

## 2. Goals and exclusions

### Goals

1. **Writing:** pieces that are comfortable to read at any length, with notes beside the text on wide screens.
2. **Images:** photographs shown large and sharp, with an observation log for astrophotography.
3. **About:** who Dylan is, briefly.
4. An **archive** of every entry, newest first.
5. A look that is recognizably this site's own: the sky and paper surfaces, generated glyphs, and the moon phase.
6. Fast pages that work without JavaScript, with fonts and images served from the site itself.

### Explicit non-goals for now

- Projects and Notes sections. They may come back later; ask before adding them.
- Series, tags pages, comments, likes, view counts or analytics.
- An RSS feed. For a site this size, the archive is enough.
- A CMS or an admin page. Entries are MDX files in the repository.
- A client-side framework such as React or Vue. Astro components and small scripts are enough.
- Hand-drawn illustrations for every entry. Generated glyphs take their place; hand-made work is added when Dylan
  makes it, with placeholders until then (§5).
- A light/dark toggle. The sky and paper surfaces are the site's two looks, and each section uses the one that suits it.

## 3. Sections and pages

| Page     | Surface                                                              | What it shows                                                                                   |
| -------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Home     | A dusk sky ending in low hills, with cards of paper overlapping them | A short introduction, the most recent pieces, a recent image, and a short "Lately" passage      |
| Writing  | Sky, with the list on paper                                          | Every piece, newest first                                                                       |
| A piece  | A sheet of paper on the sky                                          | Title, subtitle, kind, date and length, the text with notes, figures and callouts               |
| Images   | Sky                                                                  | Every image, newest first, shown large                                                          |
| An image | Sky                                                                  | The image, its text, and for astrophotography the observation log and the moon phase that night |
| Archive  | Sky, with each entry on paper                                        | Every entry with its date, kind, a line of text and its glyph                                   |
| About    | A sheet of paper on the sky                                          | Who Dylan is                                                                                    |

Every page has the same header (name, then WRITING / IMAGES / ABOUT in mono labels) and the same footer: a line
broken by the moon's eight phases with today's marked, then the place and a link to the archive.

## 4. Visual rules

**Type:** EB Garamond for text and headings; IBM Plex Mono for labels, dates, captions and navigation.

**Kept from the concept images:**

- Sky behind every page, with what is read laid on it in pieces of paper. Paper has slightly deckled edges, is
  lighter in the middle and warmer toward the edges, and has a faint mottled texture. The sky and the paper share
  one fine grain, scanned from real paper, so the sky reads as dark paper and the pieces lie flat on it with only
  a small shadow.
- Rose paper for the Lately passage and for callouts. Lately has an engraving of tonight's moon beside it.
- At most one atmospheric moment per page. On the home page it is the dusk sky ending in low hills.
- A generated glyph for each entry, drawn from its slug.
- The moon's phases in the footer.
- Notes in the right margin of a piece on wide screens, opened beside the text on narrow ones.
- Figures and images with mono captions.
- The observation log for astrophotography.

**Dropped:**

- The painted landscape header repeated on every page.
- Ragged torn edges and wavy dividers between sections. Paper edges are only slightly deckled.
- Paper as flat bands across the page. Paper is always a piece laid on the sky.
- Speckled noise textures.
- Collage-textured tiles.
- Tape, sprigs, jellyfish and similar decoration.
- Tiny mono text on dark backgrounds. Mono text on sky is at least the label size, in the muted starlight color.

## 5. Images and placeholders

- Dylan's own photographs are used wherever they exist. They are processed by `astro:assets` into several widths
  and modern formats when the site is built.
- Where the design needs something Dylan will make by hand and hasn't yet, a free placeholder stands in: public
  domain or openly licensed work that fits, such as paintings from museum open-access collections, plates from the
  Biodiversity Heritage Library, or images from NASA, ESA and ESO. Each one is listed in
  `src/assets/placeholders/CREDITS.md` with its source, author and license, so it can be found and replaced.
- Every image has alt text that describes what it shows.

## 6. Open questions

- The kinds of piece to start with (essay, reflection, others) and whether a kind needs its own look.
- Whether an image entry can hold several photographs.
- What the home page's sky shows instead of the gradient and generated hills that stand in for a painted dusk.
- Where the site is hosted and how it is deployed.
