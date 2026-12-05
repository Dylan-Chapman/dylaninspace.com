# Glossary

The words this site uses for its own concepts. Use them in page text, alt text, docs, comments, commit messages
and new identifiers, so each word means one thing everywhere. Older code identifiers that use a word listed under
"Instead of" are renamed when that code next changes.

## How the terms fit together

```
Site               Writing · Images · About, plus the archive
├ Entry            anything with its own page and date
│ ├ Piece          an entry under Writing
│ │   notes, figures, callouts, reference cards
│ └ Image          an entry under Images
│     observation log (astrophotography only)
└ Archive          every entry, newest first

Surface            the sky every page is, and the paper laid on it
Generated art      glyphs, deckled edges, the horizon, the moon
```

## Terms

| Term                 | Meaning                                                                                                                                                                                                                                                                                                   | Instead of                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| **Section**          | One of the top-level parts of the site in the main navigation: Writing, Images and About.                                                                                                                                                                                                                 | category, area                               |
| **Entry**            | Anything with its own page and a date that appears in the archive: a piece or an image.                                                                                                                                                                                                                   | post, item, content                          |
| **Piece**            | An entry under Writing. Its **kind** (essay, reflection and so on) is a label shown with it, not a separate section.                                                                                                                                                                                      | post, article, blog post                     |
| **Image**            | An entry under Images: one photograph, or a small set taken together, with a title and a few lines of text.                                                                                                                                                                                               | photo post, gallery, shot                    |
| **Astrophotography** | An image of the night sky. Its page adds an observation log.                                                                                                                                                                                                                                              | astro, deep-sky post                         |
| **Observation log**  | The details listed beside an astrophotography image: the object, filters, sessions, telescope, camera, mount and site.                                                                                                                                                                                    | metadata, specs, acquisition details         |
| **Archive**          | The list of every entry, newest first, with its date, kind and glyph.                                                                                                                                                                                                                                     | index, feed, blog                            |
| **Note**             | Extra text attached to a point in a piece, written as a Markdown footnote. On narrow screens it opens beside the text when its number is chosen; on wide screens it is shown in the right margin. All of a piece's notes are also listed at its end.                                                      | footnote, sidenote, inline note, margin note |
| **Figure**           | An image, chart or drawing inside a piece, with a caption.                                                                                                                                                                                                                                                | illustration, embed                          |
| **Caption**          | The short mono text under a figure or an image card.                                                                                                                                                                                                                                                      | label (for this), subtitle                   |
| **Callout**          | A passage set apart in a piece on a small piece of rose paper, such as a quotation the piece leans on.                                                                                                                                                                                                    | pull quote, highlight, box                   |
| **Reference card**   | A summary of a Wikipedia or Stanford Encyclopedia of Philosophy article, fetched when the site is built and shown in a piece.                                                                                                                                                                             | preview, embed, wiki card                    |
| **Surface**          | How part of a page looks: **sky** (dark and atmospheric, behind everything on every page) or **paper** (light, for reading, laid on the sky in pieces). Each sets the text, muted text, rule and accent colors for what is inside it.                                                                     | theme, mode, background                      |
| **Paper**            | A piece of paper laid on the sky: a card, the Lately passage, or the sheet a piece is written on. It is lighter in the middle and warmer toward its deckled edges, and cream or rose.                                                                                                                     | box, panel, container                        |
| **Deckled edge**     | The slightly uneven edge of every piece of paper, as on handmade paper. Neighboring pieces usually get different edges.                                                                                                                                                                                   | torn edge, border                            |
| **Horizon**          | The low hills where the home page's dusk sky ends. The nearest hills are the color of the page, so the sky has no hard edge.                                                                                                                                                                              | divider, wave, banner                        |
| **Glyph**            | The small contour drawing generated for each entry from its slug. The same slug always gives the same glyph.                                                                                                                                                                                              | icon, logo, avatar, thumbnail                |
| **Moon phase**       | The moon's phase on a night: in the footer as a row of the eight phases with today's marked, engraved beside the Lately passage, and in observation logs as a small square of night sky, so a full moon looks bright and a new moon dark even on paper. Today's phase is updated in the reader's browser. | moon widget                                  |
| **Page heading**     | The top of every page: an optional link back, a label, the title, a line under it and a short accent rule.                                                                                                                                                                                                | page title, header (for this)                |
| **Page shell**       | The layout a page is built on: home, section page, piece or image. It places the header, the page heading, what the page holds and the footer.                                                                                                                                                            | template, wrapper                            |
| **Label**            | Small uppercase mono text for dates, kinds, navigation and other details. Set with the `label` utility.                                                                                                                                                                                                   | eyebrow, kicker, meta text                   |
| **Placeholder**      | A free image or drawing by someone else, standing in for one Dylan will make. Listed in its folder's credits file so it can be found and replaced.                                                                                                                                                        | stock image, dummy                           |

## Words to keep out of page text

- **"Post" and "blog".** The site is a collection of pieces and images, not a blog. Use "entry" when it doesn't matter which.
- **"Series".** The old site had series; this one doesn't.
- **"Note" for anything but a note.** The home page's short rose passage is labeled "Lately", not "A note".
- **"Content".** Name what it is: a piece, an image, the text.
