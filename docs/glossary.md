# Glossary

The words this site uses for its own concepts. Use them in page text, alt text, docs, comments, commit messages
and new identifiers, so each word means one thing everywhere. Older code identifiers that use a word listed under
"Instead of" are renamed when that code next changes.

## How the terms fit together

```
Site               Writing · Images · About, plus the archive and the feed
├ Entry            anything with its own page and date
│ ├ Piece          an entry under Writing
│ │   notes, figures, callouts, reference cards
│ └ Image          an entry under Images
│     observation log (astrophotography only)
└ Archive          every entry, newest first

Surface            sky or paper: how a section looks
Generated art      glyphs, the torn edge, the moon phase
```

## Terms

| Term                 | Meaning                                                                                                                                                                                                                                              | Instead of                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| **Section**          | One of the top-level parts of the site in the main navigation: Writing, Images and About.                                                                                                                                                            | category, area                               |
| **Entry**            | Anything with its own page and a date that appears in the archive: a piece or an image.                                                                                                                                                              | post, item, content                          |
| **Piece**            | An entry under Writing. Its **kind** (essay, reflection and so on) is a label shown with it, not a separate section.                                                                                                                                 | post, article, blog post                     |
| **Image**            | An entry under Images: one photograph, or a small set taken together, with a title and a few lines of text.                                                                                                                                          | photo post, gallery, shot                    |
| **Astrophotography** | An image of the night sky. Its page adds an observation log.                                                                                                                                                                                         | astro, deep-sky post                         |
| **Observation log**  | The details listed beside an astrophotography image: the object, filters, sessions, telescope, camera, mount and site.                                                                                                                               | metadata, specs, acquisition details         |
| **Archive**          | The list of every entry, newest first, with its date, kind and glyph.                                                                                                                                                                                | index, feed (for the page), blog             |
| **Feed**             | The RSS feed of entries.                                                                                                                                                                                                                             | newsletter, subscription                     |
| **Note**             | Extra text attached to a point in a piece, written as a Markdown footnote. On narrow screens it opens beside the text when its number is chosen; on wide screens it is shown in the right margin. All of a piece's notes are also listed at its end. | footnote, sidenote, inline note, margin note |
| **Figure**           | An image, chart or drawing inside a piece, with a caption.                                                                                                                                                                                           | illustration, embed                          |
| **Caption**          | The short mono text under a figure or an image card.                                                                                                                                                                                                 | label (for this), subtitle                   |
| **Callout**          | A passage set apart in a piece on a rose background, such as a quotation the piece leans on.                                                                                                                                                         | pull quote, highlight, box                   |
| **Reference card**   | A summary of a Wikipedia or Stanford Encyclopedia of Philosophy article, fetched when the site is built and shown in a piece.                                                                                                                        | preview, embed, wiki card                    |
| **Surface**          | How a section of a page looks: **sky** (dark and atmospheric) or **paper** (light, for reading). Each sets the text, muted text, rule and accent colors for what is inside it.                                                                       | theme, mode, background                      |
| **Torn edge**        | The ragged paper edge where the home page's sky ends. It appears once on the site.                                                                                                                                                                   | divider, wave                                |
| **Glyph**            | The small contour drawing generated for each entry from its slug. The same slug always gives the same glyph.                                                                                                                                         | icon, logo, avatar, thumbnail                |
| **Moon phase**       | The current phase of the moon, drawn in the footer and in observation logs, and updated in the reader's browser.                                                                                                                                     | moon widget                                  |
| **Label**            | Small uppercase mono text for dates, kinds, navigation and other details. Set with the `label` utility.                                                                                                                                              | eyebrow, kicker, meta text                   |
| **Placeholder**      | A free image or drawing by someone else, standing in for one Dylan will make. Listed in its folder's credits file so it can be found and replaced.                                                                                                   | stock image, dummy                           |

## Words to keep out of page text

- **"Post" and "blog".** The site is a collection of pieces and images, not a blog. Use "entry" when it doesn't matter which.
- **"Series".** The old site had series; this one doesn't.
- **"Note" for anything but a note.** The home page's short rose passage is labeled "Lately", not "A note".
- **"Content".** Name what it is: a piece, an image, the text.
