# Glossary

The words this site uses for its own concepts.
Use them in page text, alt text, docs, comments, commit messages and new identifiers, so each word means one thing everywhere.
Older code identifiers that use a word listed under "Instead of" are renamed when that code next changes.

## How the terms fit together

```
Site               Writing · Photography · Recordings, plus the archive
├ Entry            anything with its own page and date
│ ├ Piece          an entry under Writing
│ │   notes, figures, callouts, reference cards
│ ├ Image          an entry under Photography
│ │   In the sky, observation log, 3D view (astrophotography only)
│ └ Recording      an entry under Recordings
│     spectrogram, moments
└ Archive          every entry, newest first

Surface            the sky every page is, and the paper laid on it
Generated art      glyphs, deckled edges, the horizon, the moon
```

## Terms

- **Section:** One of the top-level parts of the site in the main navigation: Writing, Photography and Recordings.
  Instead of: category, area.
- **Entry:** Anything with its own page and a date that appears in the archive: a piece, an image or a recording.
  Instead of: post, item, content (except in the skip link's "Skip to content", which screen reader users expect).
- **Piece:** An entry under Writing.
  Its **tags** (essay, reflection and so on) are shown with it; there is no separate section for each.
  Instead of: post, article, blog post.
- **Image:** An entry under Photography: one photograph with a title and text.
  Page text calls it a photograph, as in "All photographs"; "image" is the name in the docs and code.
  The text can go on to show how the photograph was made, with figures.
  Instead of: photo post, gallery, shot.
- **Recording:** An entry under Recordings: one short field recording with a title, a spectrogram and text.
  Instead of: track, clip, audio post.
- **Spectrogram:** The flat drawing of a whole recording, with time from left to right, frequency from low to high, and brighter light for louder sound.
  Instead of: sonogram, waveform (which draws something else), visualizer.
- **Landscape:** The drawing of a recording in 3D, still on its page and in the list of recordings, and moving in its viewer, with frequency from left to right, time going away from the reader, and louder sounds as taller ridges.
  Instead of: terrain, 3D spectrogram, waterfall.
- **Frequency:** How fast a sound vibrates, in hertz, which is what the drawings and the handles measure.
  The drawings space frequencies on the mel scale, about as far apart as they sound.
  Instead of: pitch, which is how high or low a sound seems to a listener, and which wind, for one, doesn't clearly have.
- **Moment:** A point in a recording that Dylan has marked, with a time and a few words on what is heard there.
  Choosing it plays the recording from there.
  Instead of: marker, cue, annotation, chapter.
- **Damping:** Turning down part of a recording by hand, such as the hum of a distant highway, which its page then mentions.
  Each stretch of time and frequency it turns down is a **patch**.
  Instead of: noise removal, denoising, cleaning, since the sound is still there.
- **Timeline:** The small, flat drawing of a whole recording along the bottom of its viewer, where the reader chooses the time to hear.
- **Astrophotography:** An image of the night sky.
  Its page adds where it is in the sky, under "In the sky", and an observation log.
  Instead of: astro, deep-sky post.
- **Tag:** A word shown with an entry that says what it is or what it is about, such as essay or nebula.
  Instead of: category, kind (for this).
- **In the sky:** The section between an astrophotography image's text and its observation log that shows anyone where the photograph is in the sky, as seen from the site, ending in the finder chart.
  It needs a plate solve.
  Instead of: sky position, location.
- **Observation log:** What's listed under an astrophotography image's text, on the same sheet of paper: how the photograph was made, from the **total exposure** and the **exposures** through each filter to the equipment.
  Instead of: metadata, specs, acquisition details.
- **Viewer:** Where an image's photograph opens to fill the screen, so it can be zoomed in on and moved around, or where a recording opens to be played and its landscape turned.
  Instead of: lightbox, modal, zoom.
- **3D view:** A second way to look at an astrophotography image in its viewer: travel from Earth toward the photographed object, past the real stars in front of it, each placed at its distance from the Gaia catalog.
  Instead of: depth view, flythrough, star field.
- **Trip in from the ground:** The start of the 3D view, for an image with a finder chart: the first panel's sky at night, which the reader travels into until they reach the photograph from Earth.
  "Trip" on its own can also mean a trip to one object, so say which one when both could be meant.
  Instead of: flyover, zoom-in, intro animation.
- **Trip to one object:** A way through the 3D view to one of the other objects in the photograph, at that object's own distance, such as the trip to the Tadpoles.
  The entry gives an object one with `trip-in-3d`, and the reader chooses it by traveling toward the object from Earth.
  Instead of: object flight, destination view.
- **Plate solve:** Where a photograph points on the sky and how much of it each pixel spans, found by matching the photograph's stars to a catalog.
  "In the sky" and the observation log work out where the photograph is in the sky from it, and the 3D view uses it to place each star on the photograph.
  Instead of: astrometry, WCS (in page text).
- **Finder chart:** The charts at the end of "In the sky" that close in on where a photograph is: the sky facing it on the evenings it's highest, marking a small area, and that area enlarged with the photograph in its frame.
  The trip in from the ground can replace the second.
  Instead of: star map, sky map.
- **Starless:** A version of a photograph with its stars removed, used by the 3D view so the stars can be drawn at their own distances.
  Instead of: star-removed, nebula-only.
- **Archive:** The list of every entry, newest first and grouped by year, with its date, whether it is writing, a photograph or a recording, and its glyph.
  Instead of: index, feed, blog.
- **Related:** Two entries that link to each other at the end of their pages, because one names the other in its frontmatter.
  Instead of: see also, linked, connected.
- **Note:** Extra text attached to a point on a page: a Markdown footnote in a piece's or an image's text, or one an image page adds itself.
  It opens under the line; in a piece on wide screens it is shown in the right margin instead.
  Instead of: footnote, sidenote, inline note, margin note.
- **Figure:** An image, chart or drawing inside a piece, with a caption.
  Instead of: illustration, embed.
- **Side view:** A view in an astrophotography image's viewer, beside the photograph and the 3D view, that pulls the photograph apart along the line from Earth, placing its objects, the galaxies behind and the stars at their distances, seen from a little to the side.
  Readers see it called "Distances", as in the viewer's choice of view; "side view" is the name in the docs and code.
  Instead of: layer view, exploded view.
- **Caption:** The short mono text under a figure or an image card.
  Instead of: label (for this), subtitle.
- **Callout:** A passage set apart in a piece on a small piece of rose paper, such as a quotation the piece leans on.
  Instead of: pull quote, highlight, box.
- **Reference card:** A summary of a Wikipedia or Stanford Encyclopedia of Philosophy article, fetched when the site is built and shown in a piece.
  Instead of: preview, embed, wiki card.
- **Surface:** How part of a page looks: **sky** (dark and atmospheric, behind everything on every page) or **paper** (light, for reading, laid on the sky in pieces).
  Each sets the text, muted text, rule and accent colors for what is inside it.
  Instead of: theme, mode, background.
- **Paper:** A piece of paper laid on the sky: a card, the Lately passage, or the sheet a piece is written on.
  It is lighter in the middle and warmer toward its deckled edges, and cream or rose, or night for a scrap of the sky's paper.
  Instead of: box, panel, container.
- **Scrap:** A small piece of paper laid on a page that holds one link to choose: night paper for the page's main thing to do, such as "Travel there in 3D" under a finder chart, or rose for a lesser one, such as "Show them on the photograph".
  Instead of: button, CTA, chip, note.
- **Deckled edge:** The slightly uneven edge of every piece of paper, as on handmade paper.
  Neighboring pieces usually get different edges.
  Instead of: torn edge, border.
- **Horizon:** The low hills where the home page's dusk sky ends, with reeds and grass standing on them in silhouette.
  The nearest hills are the color of the page, so the sky has no hard edge.
  Instead of: divider, wave, banner.
- **A recording's sky:** The night, dusk or mist behind a recording's landscape, on its page, in its viewer and in the list of recordings.
  Each is a picture, and a light on the landscape to match it.
  Where it's clear that a recording is meant, "sky" is enough; anywhere else, "sky" is the surface, and "dusk" is the home page's sky.
  Instead of: starfield, backdrop, theme.
- **Glyph:** The small line drawing generated for each entry from its slug, in one of several forms.
  The same slug and form always give the same glyph.
  The site has one of its own, shown on the home page and drawn as its favicon.
  Instead of: icon, logo, avatar, thumbnail.
- **Share image:** The picture shown with a link to a page when it's shared in a message or a post: an image's photograph, or else a glyph on the sky.
  Instead of: OG image, social card, link preview.
- **Moon phase:** The moon's phase on a night: in the footer as a row of the eight phases with today's marked, and on paper beside the Lately passage and in observation logs, where its dark side is shaded in pencil-like lines.
  Today's phase is updated in the reader's browser.
  Instead of: moon widget.
- **Page heading:** The top of every page: a label, the title, a line under it, an entry's details and a short accent rule.
  Instead of: page title, header (for this).
- **Page shell:** The layout a page is built on: home, section page, piece, image or recording.
  It places the header, the page heading, what the page holds and the footer.
  Instead of: template, wrapper.
- **Label:** Small uppercase mono text for dates, kinds, navigation and other details.
  Set with the `label` utility.
  Instead of: eyebrow, kicker, meta text.
- **Worth finding:** The short list of things to look for in an astrophotography image's photograph, chosen by hand, each with a line on why.
  In the code, one of them is a **pick**.
  A **place** is one that no catalog lists, such as a pillar in a nebula, outlined by hand.
  Instead of: tour, highlights, points of interest.
- **Object labels:** The rings and names that mark the other objects in an astrophotography image's photograph, on the page and in the viewer.
  Their names are set in the `label` style.
  Instead of: annotations, overlays.
- **Galaxies behind:** The galaxies far behind an astrophotography image's photographed object that show in its photograph, found by `npm run catalog` rather than listed by the entry.
  Instead of: background galaxies, field galaxies.
- **Quasars behind:** The quasars far behind an astrophotography image's photographed object that show in its photograph as points of light, found by `npm run catalog` with the galaxies behind.
  Instead of: QSOs, active galaxies.
- **Placeholder:** A free image or drawing by someone else, standing in for one Dylan will make.
  Listed in its folder's credits file so it can be found and replaced.
  Instead of: stock image, dummy.

## Words to keep out of page text

- **"Post" and "blog".** The site is a collection of pieces, images and recordings, not a blog.
  Use "entry" when it doesn't matter which.
- **"Series".** The old site had series; this one doesn't.
- **"Note" for anything but a note.** The home page's short rose passage is labeled "Lately", not "A note".
- **"Content".** Name what it is: a piece, an image, a recording, the text.
