# Site Specification

**Status:** Redesign in progress on the `redesign` branch.
Nothing is deployed yet.
The old site is kept at the git tag `archive/blog-v1`; none of its entries are brought over, so the new site starts empty.  
**Design principle:** A quiet place to read Dylan's writing and look at Dylan's photographs, with the smallest site that does so.

## 1. Context

The old site was organized as a blog with posts, notes and series.
That shape no longer fit how Dylan wants to present ideas, so its content and design were removed, and the site starts again with a small set of sections and a new look.
The concept images in `design/concepts/` were made with an image generator while exploring ideas; some parts of them are kept and others are deliberately dropped (§4).

## 2. Goals and exclusions

### Goals

1. **Writing:** pieces that are comfortable to read at any length, with notes beside the text on wide screens.
2. **Images:** photographs shown large and sharp, with an observation log for astrophotography.
3. **About:** who Dylan is, briefly.
4. An **archive** of every entry, newest first.
5. A look that is recognizably this site's own: the sky and paper surfaces, generated glyphs, and the moon phase.
6. Fast pages that work without JavaScript, with fonts and images served from the site itself.

### Explicit non-goals for now

- Projects and Notes sections.
  They may come back later; ask before adding them.
- Series, comments, likes, view counts or analytics.
- Pages that list the entries with a tag.
  Tags are shown with each entry in the lists for now.
  An image's own page leaves them out; once tag pages exist, they can come back as links at the end of the page.
- An RSS feed.
  For a site this size, the archive is enough.
- A CMS or an admin page.
  Entries are MDX files in the repository.
- A client-side framework such as React or Vue.
  Astro components and small scripts are enough.
- Hand-drawn illustrations for every entry.
  Generated glyphs take their place; hand-made work is added when Dylan makes it, with placeholders until then (§5).
- A light/dark toggle.
  The sky and paper surfaces are the site's two looks, and each section uses the one that suits it.

## 3. Sections and pages

| Page     | Surface                                                              | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | A dusk sky ending in low hills, with cards of paper overlapping them | A short introduction, the most recent pieces, a recent image, and a short "Lately" passage                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Writing  | Sky, with the list on paper                                          | Every piece, newest first                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| A piece  | A sheet of paper on the sky                                          | Title, subtitle, tags, date and length, the text with notes, figures and callouts, then links to the newer and older piece                                                                                                                                                                                                                                                                                                                                                                                     |
| Images   | Sky                                                                  | Every image, newest first, shown large, with when it was taken                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| An image | Sky, with the heading, text and log on paper                         | The photograph first, which opens in a viewer to zoom in on, for an image with a 3D view a bar under the photograph that opens it, then on paper the title and when it was taken and published, its text, and for astrophotography where the photograph is in the sky and how large what it shows is, then the observation log with the total exposure compared with the eye, how long each filter took, the moon on each night it was taken and, last, the equipment, then links to the newer and older image |
| Archive  | Sky, with a sheet of paper for each year                             | Every entry under the year it was published, with its date, whether it is writing or an image, a line of text and its glyph                                                                                                                                                                                                                                                                                                                                                                                    |
| About    | A sheet of paper on the sky                                          | Who Dylan is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Pieces and images have tags, such as "essay" or "nebula", instead of fixed kinds.
An image has one photograph at the top of its page; its text can go on to show how the photograph was made, with figures such as the separate color channels, the stretch, the curves or an annotated version.
An image's heading is centered at the top of the paper under the photograph, like a title page, and an image with no text still gets a small sheet with its heading, like the label under a print.
Every heading puts the title first and the details, such as dates, under it; on phones the details go one per line.
An astrophotography image's heading adds a line between the title and the dates, in the text's typeface and size but gray, saying what the photograph shows: the kind of object and the catalog names people know it by, such as "Emission nebula and open cluster · NGC 2237 · Caldwell 49 · Sh2-275".
The Sharpless name comes from SIMBAD, along with the object's size, and is added when the entry doesn't already give it.
It goes in the heading because a reader wants to know what they're looking at before the text, and it keeps the observation log about how the photograph was made and "In the sky" mostly about where it is.
It isn't in small capitals like the dates, since two lines of them under the title would read like a form, and the names read better as words than as codes.
An astrophotography image with a plate solve shows where it is in the sky, in its own section between the text and the observation log: the constellation, or the constellations it reaches into, when and where to look for it from the site's latitude, such as "February evenings, high in the south", and how much sky it spans compared with the full moon.
A line above them, "As seen from my backyard in Oklahoma, 36° north", says where that is, since a reader far from there sees the photograph at other times and other heights, or never.
The first panel's caption and the 3D view's label on the ground name Oklahoma again, since the view from the ground is the one thing in the section that is only true there.
A small box labeled "Seen from Earth" draws that comparison, so it reads as how large the photograph looks from here rather than how large what it shows is: the photograph as photographed, printed as a negative in ink the way sky surveys printed their plates, beside a full moon the size of the moons in the observation log.
On wider screens it sits beside these lines, hanging from the section heading's rule, and on phones it goes under them.
It also says how to find it from a star near it, measured in fists held at arm's length, the way people find things in the sky: start from a pattern they know, then from one of its stars, such as "About half a fist at arm's length below Aljanah, at one end of the Northern Cross's arms".
The star is one of the brightest stars, which people know by name alone, or a star of a pattern the chart draws, down to magnitude 3.5, with where it is in the pattern.
It's the nearest of these, unless a much brighter one is only a little farther; a photograph farther than three fists from all of them doesn't get the line.
It comes before the observation log because it shows anyone where the photograph is in the sky, while the log is for photographers.
Most of what's photographed is too faint to see by eye, so the section mostly gives a sense of place, such as "just beside Tejat, at Gemini's feet"; for the few things the eye can see, the same lines work as directions too.
The numbers a photographer would use, the middle of the photograph in right ascension and declination and its pixel scale, go in the observation log.
These are worked out from the plate solve when the site is built, so they're never typed by hand.
Right after the line on how much sky it spans, another, labeled "Real size", says how large the photographed object really is, such as "About 130,000 light-years across", so the reader can set the size in our sky beside the real one.
It's the one line in "In the sky" about what the object is rather than where it is, and it sits there because it turns the line above it from an angle into a size.
Its label says "Real" so it isn't read as the photograph's size, next to the line on how much sky the photograph spans.
Under it, a line labeled "Its light" says when the light in the photograph left and when it was gathered, such as "Left about 4,600 years ago, gathered over six nights in January 2023", from the object's distance and the nights it was taken.
It gives the distance as how long ago the light left, so "Real size" leaves the distance out rather than saying the same number twice; an image with no nights listed says the distance in "Real size" instead.
It's there to set the nights of photographing beside the time the light took to arrive, so the page moves from the backyard out to the object.
It stays plain, without lyrical wording, since the same words appear on every astrophotography image.
The size comes from a catalog's size on the sky and the image's distance, never from the photograph, since a galaxy's frame is mostly empty space and a nebula can run past the frame.
It's rounded to one figure, or two when it starts with 1, and says "about", since catalogs disagree: the Pinwheel is 21.9′ across in the measurement SIMBAD lists, about 130,000 light-years, but 170,000 light-years is often quoted from an older, wider measurement.
Something a catalog measures as long and thin is "from end to end" rather than "across".
When the catalog gives only the widest extent, as the Sharpless catalog does for the Rosette and the California, the size is "at its widest", since the cloud may be much narrower the other way.
A note on the line names the catalog and the name it lists the object under, such as M 101 or Sh2-275, since the page itself may call it something else, and that name links to the catalog's record of the object: the object's page in SIMBAD, or its row of the Sharpless catalog in VizieR, rather than the paper that measured it, since a reader can find the size on that page but would have to search a paper's tables for it.
The note gives the size on the sky in arcminutes as the catalog lists it, such as "21.88′ by 20.89′", so the numbers match what the reader finds there.
The note also says when the size is more than the photograph spans, and explains that a galaxy or a nebula fades gradually into the dark, so its size depends on how faint an edge it's measured to.
After "Real size", a line labeled "Also in view" names the other galaxies and nebulae the entry lists in the photograph, such as the small galaxies around the Pinwheel.
It groups them by how far away they are compared with the photographed object, nearest first, such as "NGC 5477 and NGC 5474 lie about as far away as the Pinwheel Galaxy; NGC 5485, NGC 5422 and NGC 5473 lie about four to five times as far away."
The comparison is there because objects that look close together in a photograph are often far apart, and it names the photographed object only in the first group, so the line doesn't repeat it.
An object at least 1.75 times as far away, or that much nearer, is "about twice" or "about N times" as far; one within a quarter of the photographed object's distance is "about as far away".
When the entry doesn't give the photographed object's distance, each object gives its own instead, and objects SIMBAD lists no distance for come last.
A second sentence counts the galaxies far behind the photographed object that show in the photograph, and says how long ago we see them as they were rather than how far away they are, such as "Far behind the Pinwheel Galaxy are 18 more galaxies, seen as they were roughly 83 million to 1.2 billion years ago."
It gives time rather than distance because, for galaxies that far away, how long their light has traveled and how far away they are now differ, and the time is the part that surprises a reader.
The years are "roughly" because a galaxy's own motion adds to its redshift, and how fast the universe expands is still uncertain.
The line stays short and the names aren't links, so the row reads as calmly as the others; where each object is, what kind it is and its link to SIMBAD are in the viewer, one step away.
Under it, a scrap of rose paper, "Show them on the photograph", opens the viewer with the objects labeled.
It's rose rather than night paper because it's a lesser thing to do than the trip in from the ground, and the page keeps one atmospheric moment.

Pointing at the page's photograph labels the same objects on it, as a preview of what the viewer shows: a ring around each at the size SIMBAD lists, with a short line up to its name.
Touch screens have no pointing, so on a phone the link and the viewer's "Labels" button are the way to the labels.
The entry lists the objects by their SIMBAD names, with their kind as it should read, since SIMBAD's kinds are written for astronomers.
`npm run catalog` fetches where each one is and how large, and how far away it is, as the middle of the distances SIMBAD lists measurements of, so no distance is typed by hand.
It also prints the larger objects SIMBAD lists in the photograph that the entry leaves out, as suggestions to add.
Under the section's lines, a finder chart closes in on the photograph in two numbered panels.
The photograph's frame is in the accent color wherever it appears, and nothing else is.
The first is the sky as it looks facing south, or north, on the evenings the photograph is highest, above the dusk sky's low hills drawn in diagonal hatching, with the compass points on the ground: the bright stars by name, the patterns people know and the ones near popular photographs, and the photograph's frame, drawn to scale but never smaller than a speck, in the middle of a small square outlined like the second panel's border and numbered 2, as an atlas marks an enlarged inset.
It names a pattern when most of it is in view, and always names the one "Finding it" starts from, so the reader knows what to look for.
When the star "Finding it" starts from is outside the usual view, the panel widens to take it in.
The second is that area enlarged, a little more sky than binoculars show, or four times the photograph's width if that's more, showing what the first does and adding every star the eye can see from a dark site, with the photograph in its frame printed as a negative.
It stretches to take in the star or pattern that "Finding it" starts from, as long as it then spans no more than 20°, and names it in place of the names of its own stars; a landmark farther away gets its name at the panel's edge with an arrow pointing toward it.
Its compass goes in whichever corner covers the fewest stars and lines.
The second is drawn from the first, so both are the same way up as the sky looks on those evenings: north up and east to the left facing south, and the other way round facing north.
Stars are drawn small enough that the brightest don't outweigh the photograph.
They're drawn in ink like the rest of the paper, with names in italic like a printed star atlas, and their captions are set like any other figure's.
For an image with a 3D view, a small scrap of night paper at the right end of the first panel's caption, or on its own line under the caption on a phone, "Travel there in 3D", opens the 3D view on that same sky at night and travels in to the photograph, ending at the view from Earth.
It's there because a still chart shows where the photograph is, but closing in from the whole sky to the photograph shows how small it is and how it sits among the stars the reader knows.
The trip takes the second panel's place, so for these images the second panel, its square on the first panel and the first panel's number show only to readers who prefer reduced motion, have JavaScript turned off, or whose browser can't show the 3D view.
The scrap is hidden for those readers, since the trip is all motion or can't run, and they get both still panels instead.
The scrap is a piece of the sky's own paper laid on the page, with the link in the serif and an arrow, so it reads as something to choose rather than as one of the labels; it lifts a little under the pointer.
The observation log starts with what most readers care about and ends with what only photographers care about: first the total exposure, then how long each filter took, then the moon on each night, then the details, such as the equipment.
The total exposure is its headline, as a short line such as "20 h 12 min gathering light", since that's the number that means something to anyone.
Under it, a sentence compares it with the eye, for anyone who wonders why the photograph shows so much more than they could see: "That's about 700,000 times longer than the tenth of a second over which your eye normally gathers light."
It's rounded to one figure, since estimates of the eye's time run from a twentieth to a fifth of a second, but it still checks out against the total: 20 hours is 72,000 seconds, or 720,000 tenths of a second.
A note on the sentence says what the comparison leaves out: it compares only time, while the telescope's opening and the camera's sensor also gather far more light than the eye.
An image has a subtitle only when there's something to say that the line on what it shows, the details and the observation log don't already cover, rather than a stock line such as how many nights it took.

An astrophotography image can also have a 3D view: from the viewer, the reader travels from Earth toward the photographed object through the real stars in front of and behind it, placed at their distances from Gaia.
It is an addition on top of a page that works without it.
The photograph, its text and the plain viewer stay as they are, and the 3D view's code loads only when it is opened.
Because the 3D view is easy to miss behind the viewer's button, a bar under the photograph, inside its outline, says "View in 3D" and opens the viewer straight into it.
The bar belongs to the photograph rather than the heading, since the 3D view is a way of looking at the photograph, and it doesn't cover any of the picture.
Without JavaScript or WebGL2 the bar is hidden, since the 3D view can't work.

Choosing a star in the 3D view opens a panel beside the stage, or under it on a phone or a screen held upright, so it never covers the star; the view moves sideways if it has to, to keep the star in sight.
The panel's summary says what kind of star it is, how far away it is, and at most one more thing Gaia found about it, such as that it changes in brightness or isn't a star at all, or how hot its spectrum says it is.
Every sentence is worked out from Gaia's measurements, or from what SIMBAD lists, so it never claims more than they do.
Where Gaia can't pin down a star's temperature, because its two estimates disagree or its one estimate is too uncertain, the details give both estimates or the range, and the summary calls the star hot only if every estimate does.
When the estimates disagree, it says the star may be hot but that they disagree.
A star astronomers have written about often is called by its name.
For a reader who wants to dig further, the details show how well the distance is known, what Gaia measured and what SIMBAD lists, each with a link to the star in that catalog and a caption crediting the source and its license there, where the data are shown, rather than on a separate page.
Under the stage, the panel first shows only the summary, with the top of the details fading out below it, under a pair of arrows, to show there's more.
Tapping the faded details, or dragging the bar at the panel's top up, shows the details in up to half the screen.
Dragging the bar down closes the panel, and tapping the bar does the same as dragging it up or back down.
The panel keeps its height from one star to the next, and the details fold away again when the reader moves the view, so the sky comes back without closing the panel.
Beside the stage there's room to show them under the summary.

The 3D view shows only the sky in the photograph and a little way past its edges.
On a screen of a different shape, such as a phone held upright, the photograph fits the width and leaves dark sky above and below it, with no nebula and no stars.
This is a known limit, and it's left that way on purpose.
Opening partway in would hide it but break the promise that the view from Earth is exactly the photograph.
Fetching stars further out would put stars in that dark sky, but the image's star data would be more than twice the size, and the nebula would still stop at the photograph's edge.

Every page has the same header (name, then WRITING / IMAGES / ABOUT in mono labels) and the same footer: a line broken by the moon's eight phases with today's marked, then the place and a link to the archive.

## 4. Visual rules

**Type:** EB Garamond for text and headings; IBM Plex Mono for labels, dates, captions and navigation.

**Drawings on the sky and on paper:** the sky is the world, and paper is where things about it are written down.

- Things in the world, such as the hills, the reeds on them and the moon in the footer, are drawn on the sky as filled shapes and silhouettes, without outlines or shading lines.
- Drawings on paper are line work in the text color, shaded in fine diagonal lines like the moon's, and each one records something real: an entry (its glyph), a date (the moon) or an observation.
  Glyphs are made things, so they can also be shown on the sky, as on the home page.
- A drawing that is neither part of the world nor a record of something is decoration, and is left out.

**Kept from the concept images:**

- Sky behind every page, with what is read laid on it in pieces of paper.
  Paper has slightly deckled edges, is lighter in the middle, and a warm shade fades in from its edges.
  The sky and the paper share one fine grain, scanned from real paper, so the sky reads as dark paper and the pieces lie flat on it with only a small shadow.
- Rose paper for the Lately passage and for callouts.
  Lately has an engraving of tonight's moon beside it.
- At most one atmospheric moment per page.
  On the home page it is the dusk sky ending in low hills, with a few reeds and tufts of grass standing on them in silhouette.
- A generated glyph for each entry, drawn from its slug.
- The moon's phases in the footer.
- Notes in the right margin of a piece on wide screens, opened under the line on narrow ones.
- Figures and images with mono captions.
- The observation log for astrophotography.

**Dropped:**

- The painted landscape header repeated on every page.
- Ragged torn edges and wavy dividers between sections.
  Paper edges are only slightly deckled.
- Paper as flat bands across the page.
  Paper is always a piece laid on the sky.
- Speckled noise textures.
- Collage-textured tiles.
- Tape, jellyfish and similar decoration, and plants drawn on paper only to decorate it, such as a sprig beside a label or a heading.
- Tiny mono text on dark backgrounds.
  Mono text on sky is at least the label size, in the muted starlight color.

## 5. Images and placeholders

- Dylan's own photographs are used wherever they exist.
  They are processed by `astro:assets` into several widths and modern formats when the site is built.
- Where the design needs something Dylan will make by hand and hasn't yet, a free placeholder stands in: public domain or openly licensed work that fits, such as paintings from museum open-access collections, plates from the Biodiversity Heritage Library, or images from NASA, ESA and ESO.
  Each one is listed in `src/assets/placeholders/CREDITS.md` with its source, author and license, so it can be found and replaced.
- Every image has alt text that describes what it shows.

## 6. Open questions

- What the home page's sky shows instead of the gradient and generated hills that stand in for a painted dusk.
- Where the site is hosted and how it is deployed.
