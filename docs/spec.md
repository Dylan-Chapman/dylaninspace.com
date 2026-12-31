# Site Specification

**Status:** The redesign is merged, and nothing is deployed yet.
The old site is kept at the git tag `archive/blog-v1`; none of its entries are brought over, so the new site starts empty.  
**Design principle:** A quiet place to read Dylan's writing, look at Dylan's photographs and hear Dylan's recordings, with the smallest site that does so.

This document says what the site has, why, and what it leaves out.
How the viewer and its views behave is in [`viewer.md`](viewer.md), and how the code is arranged is in [`architecture.md`](architecture.md).

## 1. Context

The old site was organized as a blog with posts, notes and series.
That shape no longer fit how Dylan wants to present ideas, so its content and design were removed, and the site starts again with a small set of sections and a new look.
The concept images in `design/concepts/` were made with an image generator while exploring ideas; some parts of them are kept and others are deliberately dropped (§4).

## 2. Goals and exclusions

### Goals

1. **Writing:** pieces that are comfortable to read at any length, with notes beside the text on wide screens.
2. **Photography:** photographs shown large and sharp, with an observation log for astrophotography.
3. **Recordings:** short field recordings, each with a drawing of its sound.
4. **An introduction:** who Dylan is, briefly, at the top of the home page.
5. An **archive** of every entry, newest first.
6. A look that is recognizably this site's own: the sky and paper surfaces, generated glyphs, and the moon phase.
7. Fast pages that work without JavaScript, with fonts and images served from the site itself.

### Explicit non-goals for now

- Projects and Notes sections.
  They may come back later; ask before adding them.
- An About page.
  The introduction is a few sentences, so it's on the home page, where every page's header links.
  A page of its own can come back when there's more to show, such as photographs of Dylan's animals.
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

- **Home:** a short introduction to who Dylan is, the most recent pieces, a recent image and a short "Lately" passage.
  It's on a dusk sky ending in low hills, with cards of paper overlapping them.
- **Writing:** every piece, newest first, in a list on paper over the sky.
- **A piece:** the title, subtitle, tags, date and length, the text with notes, figures and callouts, then any related entries and links to the newer and older piece.
  It's written on a sheet of paper on the sky.
- **Photography:** every image, newest first by when it was shared, on the sky, with its title and the date it was shared.
  The sky in the Photography section, the list and each image's page, is neutral gray rather than night blue, nearly the same gray as the viewer, since a tint around a photograph changes how its colors look.
  The newest image is shown as wide as the page; the older ones follow in rows of smaller photographs, each its own shape and none cropped, so the page stays quick to look through as it grows.
  It shows the date each image was shared rather than when its photograph was taken, so the dates follow the order; when a photograph was taken is on its own page.
  An image's date is when its photograph was first shared anywhere, so photographs shared elsewhere before the site existed keep their own dates rather than all taking the site's first weeks.
  New photographs appear at the top, but an older one added to the site later takes its place by its old date, farther down, where a returning reader may not notice it.
- **An image:** the photograph on the sky, which opens in the viewer, then on paper its heading, its text, "In the sky" and the observation log for astrophotography, then any related entries and links to the newer and older image.
- **Recordings:** every recording, newest first by when it was shared, in a list on the sky, with a small framed picture of its landscape beside its title, tags, date, length and description, or above them on phones.
  The landscapes tell recordings apart at a glance.
  Each recording has a row rather than a tile like the photographs, since a landscape needs its words beside it to say what was recorded.
  The pictures have frames because a landscape has no edges of its own, and without them the landscapes looked scattered over the page.
  A recording's night, dusk or mist is inside its frame, and one without a sky has plain dark blue there.
  Behind a whole row, a sky made the text hard to read; kept small and framed, several can share the page.
  The section joins the navigation and the sitemap with the first published recording, so the site never shows an empty section.
- **A recording:** a still landscape of it on the sky, which opens in the viewer and plays, then a sheet of paper with its heading, a short text, the moments and how it was recorded, then any related entries and links to the newer and older recording.
- **Archive:** every entry under the year it was published, or for an image or a recording, the year it was first shared, on a sheet of paper for each year, with its date, whether it is writing, a photograph or a recording, a line of text and its glyph.

Entries of any kind can be related, such as an essay about something noticed in a photograph.
Only one of the two has to name the other, and each page then lists the other under "Related", so a reader who starts at either finds both.
An entry belongs to the section of its main part, so a photograph with a long text is still in Photography; two things that each stand on their own are two related entries.

Entries have tags, such as "essay" or "nebula", instead of fixed kinds.
An image has one photograph at the top of its page; its text can go on to show how the photograph was made, with figures such as the separate color channels, the stretch, the curves or an annotated version.
An astrophotography image's viewer can also have a side view, which pulls the photograph apart along the line from Earth, to show that what looks close together on the sky can be very far apart.
It's another way of looking at the photograph, so it's in the viewer beside the photograph and the 3D view, rather than on the paper, where a drawing made of light would clash with the ink.
A link in the text can open it, on the sentence it backs up.
Readers see it called "Distances".
The entry decides whether to show one, since it only helps a photograph whose objects lie at very different distances.
An image's heading is centered at the top of the paper under the photograph, like a title page, and an image with no text still gets a small sheet with its heading, like the label under a print.
Every heading puts the title first and the details, such as dates, under it; on phones the details go one per line.
An astrophotography image's heading adds a gray line between the title and the dates saying what the photograph shows: the kind of object and the catalog names people know it by, such as "Emission nebula and open cluster · NGC 2237 · Caldwell 49 · Sh2-275".
The Sharpless name comes from SIMBAD, or from the entry's `sharpless` number when SIMBAD doesn't link the cloud, and is added when the entry's names don't already include it.
It goes in the heading because a reader wants to know what they're looking at before the text, and it keeps the observation log about how the photograph was made and "In the sky" mostly about where it is.
It isn't in small capitals like the dates, since two lines of them under the title would read like a form, and the names read better as words than as codes.

When the photographed object has an article on English Wikipedia, a link on its own line after the text gives the article's title, such as "Rosette Nebula on Wikipedia ↗".

### A recording's page

The ideas for what comes next are in [`recordings-ideas.md`](recordings-ideas.md).

The page shows the whole recording as a still landscape on the sky: one continuous surface with frequency from low on the left to high on the right, time going away from the reader, and louder sounds as taller, brighter ridges.
Silent ground is lit faintly but clearly, in the page's picture and in the viewer, so the reader sees how far the frequencies reach and sounds stand on something rather than float.
Only a play button is on it.
It doesn't name the moments, so the reader can hear them before reading about them.
It's short enough that the title shows under it on the first screen of a laptop or a phone.
Nothing on the page moves; all playing and movement is in the viewer, as it is for a photograph.
The still landscape is an image, so the page needs no WebGL.
The page also loads what the moving landscape needs, its code and the spectrogram, since most readers came to listen and then it's ready when they press play.

A few moments, chosen by hand, are listed on the paper with a few words each.
Choosing one plays from a second before its sound, so the reader hears it begin.

The text can include pictures, such as of the animal or the woods it was recorded in, with captions as in a piece.
They go on the paper, so the drawing of the sound is still what a reader sees first.
The page has no description of the sound, since words read as corny beside the recording itself.
For someone who can't hear it, there's the drawing, along with any text, pictures and moments.
The heading says when it was recorded and, when it matters, where; the place is only as exact as the photographs', such as "Oklahoma".
The recorder, the microphones and other details come last, since they matter to the fewest readers.

A sound that gets in the way, such as a distant highway, can be turned down by hand, the way light pollution is subtracted from a photograph of the sky.
It's turned down by 12 decibels at most, so it can still be heard: the recording stays true to the place, and heavier removal leaves artifacts.
Nothing is ever added.
The details say what was turned down, how far and at which frequencies, and the text shouldn't call a place quieter than it was.
The landscape is drawn from the same sound the reader hears.
In the dev server, the viewer's "Damping" switch opens the spectrogram to draw patches on, and plays the recording with them turned down or as it was.

### A recording's viewer

Choosing the preview opens the viewer over the whole screen and starts playing in the same tap, so hearing a recording takes one tap.
The sound starts together with the landscape, so the reader sees the beginning as they hear it, but it waits for the landscape no longer than a second and a half.
While it waits, the button already says "Pause", and pressing it keeps the sound from starting.
Choosing a moment from the list opens the viewer and plays from there.
Back, Escape and "Close" close it, stop the sound and return the reader to their place in the page.
Opened again from the preview, it goes on from where it stopped, with every frequency and from the front.

Played from the page, it opens already close in, on the last nine seconds.
The reader has just seen the whole recording there, and closing in from it would either rush past or cover the first sounds.
Opened without playing, as from a link to the viewer, it shows the whole recording, and closes in once the reader plays it or moves to a time in it.
Close in, each new sound rises at the front edge, straight ahead of the reader, then drifts away and fades.
A sound starts to rise just before the reader hears it and reaches its full height just after, so what they see and hear feel like one event.
The line for the time being played crosses the landscape at the sound being heard.
It returns to the whole recording at the end, whether the reader plays to it or moves there, and going back from there closes in again, so the reader steps back through what they just heard.
During a drag it waits to zoom out until the reader lets go, so the view doesn't jump when the drag touches either end.
"Whole recording" in the bar switches between the two, and what the reader chooses there holds until the viewer closes.
Whenever it closes in or zooms out, the time being played stays in view the whole way, so a long recording doesn't rush past.
The zoom starts gently, picks up speed and settles, so it looks like a deliberate move of the camera.
At the very start, until the reader plays it, the whole recording shows and the switch is dim, since nothing has played yet to close in on.
For a reader who prefers less motion, the landscape stays on the whole recording and only the line for the time being played moves across it.

An entry can put a sky behind its landscape, which lights the landscape too:

- `sky: night` is stars and a soft stretch of the Milky Way, with the landscape in plain starlight.
- `sky: dusk` is the last of a sunset, with thin clouds and the first stars, over ridges like warm sandstone with blue shadows.
- `sky: mist` is an overcast sky with banks of mist, over gray-green ridges that fade into it with distance.

Without one, the background is plain and the landscape is in starlight.
They're named for the light rather than for places such as a desert or woods, since a place would suggest that the recording was made there.
The color comes from the light and says nothing about the sound, so louder sounds are still the taller ridges, and the brighter ones at the same distance.
In dusk the line for the time being played is starlight, since the accent color would be lost on the ridges.
The sky shows behind the preview on the page too, so opening the viewer feels like moving closer to the same scene.
There it spans the whole width of the page and fades out at the top and bottom, since a box of darker sky around the landscape looked like a video waiting to be played.
The sky stays still however the landscape is turned, since the reader turns the landscape like something held in the hand rather than walking around it.
A night sky with a horizon, which had to move as the view tilted, made turning feel unsteady, so dusk and mist have a soft glow and no horizon.
The landscape hides the sky behind it, so no star shows through a quiet part and looks like a sound.

A moment is named over the landscape only once the reader has heard its sound.
A line grows up from the sound, and then the name fades in.
The name of a sound right at the end goes on arriving after the recording stops.
Each name is in the sky above the highest peak, centered over its line, and moves to one side only to stay clear of another name's line or the edge of the screen.
The names are stacked, so none covers another.
Where there isn't room for them all up there, as on a phone, the lower names go over the ridges.
The names fade out while the landscape closes in or zooms out, since they would fly past.
A name's line comes down to the exact time and frequency the entry gives.

In the dev server, the viewer also has a "Moments" switch, which puts a crosshair on the landscape to mark the moments with.
Its two lines follow the surface through the point under the pointer, one across every frequency at that time and one through time at that frequency.
A click marks a sound, and a mark can be dragged; either goes to the loudest point nearby, unless Ctrl is held.
It isn't Shift because Firefox keeps Shift with a right-click for its own menu.
Its card has a box for each moment's words, plays each one when its number is chosen, and gives the chosen one's lines to copy into the entry, which can go in any order.
A moment is chosen by marking it, dragging its mark or clicking into its box.
Right-clicking locks the crosshair where it is, so the point can be checked from another side before a click marks it, and gives its lines to copy.
A pole stands at the crosshair and at each mark, taller than any sound, so none is lost among the ridges.
A sound hidden behind another can be marked once time is moved back to when it was at the front, by scrolling.
What's marked stays through a reload, and marks that aren't in the entry yet stay when it changes, so they can be pasted one at a time.

The landscape is seen from the front, and the reader can drag it to turn and tilt it, with a mouse or one finger, or use Shift and the arrow keys.
From the front and from the side, it's stretched to fill the screen.
As the reader turns it by hand, the view pulls back only as far as it has to for the whole landscape to show, so a slight turn still fills a phone's screen.
It doesn't move closer again until a moment after they let go, so the landscape doesn't swell and shrink as it spins.
Fitting it to the screen at every angle made it bob and swell as it turned, which was dizzying.
"Front" and "Side" in the bar go straight to those views, and the one in use is filled in until the reader turns the landscape by hand.
They turn the landscape up close, even though a corner leaves the screen for a moment on the way: pulling back and in again that fast would be dizzying.
It's one continuous surface rather than separate lines, so it reads the same from every side.
Each ridge has a thin bright line along its top and a dark gap just behind it, wherever the reader happens to be, so ridges in front of one another stay apart.
In starlight, loud sounds are the text's cream and quieter ones a cooler blue; dusk and mist have colors of their own.
Haze thins out as the view tilts toward overhead, where only brightness shows how loud a sound is.
Quiet and high sounds are drawn brighter than their strength alone would make them, so they can be seen on a phone in a lit room, even where that shows some noise: a reader who hears it sees it too.
A low lamp to the reader's left shows the shape of the ridges, and lights every slope alike from overhead, where its shadows would only hide sounds.
There's no view from above: a minute of sound takes up little of a wide screen there, and the timeline shows the same thing much wider.
A hint under it says that the reader can drag the landscape and slide its handles, and leaves each out once the reader has done it, then makes room for the landscape.
Like the photographs' hints, it's remembered on later visits and shows on a few at most; the "Controls" card says the same for a returning reader.
A phone held sideways has no room for the hint, so it's left out there.

Only the ends of the front edge are labeled, "Low" and "High frequency", with no numbers, so it reads as a drawing of the sound rather than an instrument's screen.
At each end is a handle, which the reader can slide along the edge to choose a range of frequencies, such as the birds without the wind.
The frequencies outside the range are filtered out of the sound, and their ridges and names stay in place but turn dim, so the reader sees what is being left out.
Once a handle has moved, its label says its frequency, and "All frequencies", beside the timeline, puts both handles back.
That button is dim while there's nothing to put back, rather than hidden, so nothing beside it moves.
The quieter half of what was measured is left flat, so the stronger sounds stand out.
The strongest sounds above 300 Hz set the full height, since wind is mostly below that and can be so strong that everything else would look low beside it.
The lowest frequencies slope down to the ground, since wind would otherwise stand as a bright wall along the edge.
The start and end of a whole recording slope down to it too, over a very short stretch, since a sound cut off at its full height would look lifted off the ground, with nothing under it.

"About" opens a short card, like the 3D view's, that says what the landscape measures and where it differs from what the reader hears.
Frequencies are spaced by the mel scale, about as far apart as they sound, rather than evenly in hertz.
Heights are compared only within one recording, and aren't adjusted for the ear being more sensitive to some frequencies than others.
The card also says that the quieter half is drawn flat and that the lowest frequencies, and the very start and end of a whole recording, are drawn lower than they were measured.
On a screen with a mouse or trackpad, "Controls", or Shift and ?, opens a card that lists what the mouse and the keys do, like the photographs'.
In a browser that can't draw the landscape, it leaves out the landscape's.

The controls are along the bottom: a play button, the time, "All frequencies" and the volume, with a timeline, a small, flat drawing of the whole recording, both what has played and what is still to come.
A frame on it marks the part in the landscape, both its time and its frequencies, and a tick over it marks each moment.
It takes the place of a player's progress bar: choosing any point on it plays from there.
The left and right arrow keys go back and forward 5 seconds, and up and down change the volume, as in most video players, wherever the reader last clicked; the handles and the volume keep the arrow keys only for a reader who reached them with the keyboard.
Dragging along it moves through the recording in silence, and leaves it paused or playing as it was, so a reader can look through a paused one.
The timeline's line gets wider when it has focus, since an outline would look like a second frame.
The front of the close view is always the sound at the line, rather than a part the reader can move on its own, so what they see there is what they hear.
The space bar plays and pauses, even after the reader has clicked a button with the mouse.
The names over the landscape play their moments too, and they're buttons, so the keyboard and screen readers can reach every name that shows; "Whole recording" shows every one up to the time being played.
If the reader has left out the moment's frequencies, choosing it brings all of them back, so it can be heard.
The volume lights up for a second when the arrow keys change it, since the reader is likely looking at the landscape.
The volume slider is left out on touch screens, since phones and tablets have buttons for it and little room.

The page's address keeps the frequencies, the angle and, while the recording is stopped, the time, such as `#recording?low=1200&high=5000&from=side&at=18.5`, so a reader can share what they found.
Frequencies are in hertz and times in seconds, a view turned by hand is given in degrees, such as `turn=-40&tilt=25`, and whatever is as the viewer opens is left out.
A page opened at such an address opens the viewer that way but waits for the reader to press play.

A recording's text can link to these too, with a `<RecordingLink>` around a few words, such as `<RecordingLink low={1200} from="side" at={18.5}>`.
Choosing it opens the viewer that way, with anything the link leaves out as the viewer opens, apart from the time.
It also starts playing, unless the link gives only a view.
Closing the viewer returns the reader to the text.
The build stops if a link asks for a time or a frequency the recording can't show, or for a narrower range than the handles allow.

Without JavaScript the page shows the whole spectrogram, still, over the browser's own player; each moment opens the audio file at its time, and links in the text read as plain text.
In a browser that can't draw the landscape, the viewer shows the same still spectrogram, with all its controls but the ones for the landscape.

### In the sky

An astrophotography image with a plate solve shows where it is in the sky, in its own section between the text and the observation log: the constellation, or the constellations it reaches into, when and where to look for it from the site's latitude, such as "February evenings, high in the south", and how much sky it spans compared with the full moon.
A line above them, "As seen from my backyard in Oklahoma, 36° north", says where that is, since a reader far from there sees the photograph at other times and other heights, or never.
The first panel's caption and the 3D view's label on the ground name Oklahoma again, since the view from the ground is the one thing in the section that is only true there.
A small box labeled "Seen from Earth" draws that comparison, so it reads as how large the photograph looks from here rather than how large what it shows is: the photograph printed as a negative, the way sky surveys printed their plates, beside a full moon the size of the moons in the observation log.
It also says how to find it from a star near it, measured in fists held at arm's length, the way people find things in the sky: start from a pattern they know, then from one of its stars, such as "About half a fist at arm's length below Aljanah, at one end of the Northern Cross's arms".
The star is one people know: one of the brightest, or a star of a pattern the chart draws, with where it is in the pattern.
It's the nearest of these, unless a much brighter one is only a little farther; a photograph far from all of them doesn't get the line.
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
It's rounded and says "about", since catalogs disagree: the Pinwheel is about 130,000 light-years across in the measurement SIMBAD lists, but 170,000 light-years is often quoted from an older, wider measurement.
Something long and thin is "from end to end" rather than "across", and a size the catalog gives only as the widest extent, as the Sharpless catalog does, is "at its widest", since the cloud may be much narrower the other way.
A note on the line names the catalog and the name it lists the object under, since the page itself may call it something else, and that name links to the catalog's record of the object rather than the paper that measured it, since a reader can find the size on that page but would have to search a paper's tables for it.
The note gives the size on the sky as the catalog lists it, so the numbers match what the reader finds there.
The note also says when the size is more than the photograph spans, and explains that a galaxy or a nebula fades gradually into the dark, so its size depends on how faint an edge it's measured to.

After "Its light", a line labeled "Also in view" names the other galaxies and nebulae the entry lists in the photograph, such as the small galaxies around the Pinwheel.
It groups them by how far away they are compared with the photographed object, nearest first, such as "NGC 5477 and NGC 5474 lie about as far away as the Pinwheel Galaxy; NGC 5485 lies about four times as far away."
The comparison is there because objects that look close together in a photograph are often far apart, and it names the photographed object only in the first group, so the line doesn't repeat it.
A second sentence counts the galaxies far behind the photographed object that show in the photograph, and says how long ago we see them as they were rather than how far away they are, such as "Far behind the Pinwheel Galaxy are 18 more galaxies, seen as they were roughly 83 million to 1.2 billion years ago."
It gives time rather than distance because, for galaxies that far away, how long their light has traveled and how far away they are now differ, and the time is the part that surprises a reader.
The years are "roughly" because a galaxy's own motion adds to its redshift, and how fast the universe expands is still uncertain.
A third does the same for the quasars, and says what they are, since "quasar" is a word many readers know without knowing its meaning.
The line stays short and the names aren't links, so the row reads as calmly as the others; where each object is, what kind it is and its link to SIMBAD are in the viewer, one step away.
Under it, a scrap of rose paper, "Show them on the photograph", opens the viewer with the objects labeled.
When there's only one, the scrap reads "Show it on the photograph" and opens the viewer with that object chosen instead, so its name and panel show: a galaxy behind gets a ring but no name among the labels, and a lone ring is easy to miss on a large photograph.
It's rose rather than night paper because it's a lesser thing to do than the trip in from the ground, and the page keeps one atmospheric moment.

Pointing at the page's photograph labels the same objects on it, and the photographed object among them, as a preview of what the viewer shows.
Touch screens have no pointing, so on a phone the link and the viewer's "Labels" button are the way to the labels.
The entry lists the objects by their SIMBAD names, with their kind as it should read, since SIMBAD's kinds are written for astronomers.
Where they are, how large and how far away is fetched from SIMBAD, so no distance is typed by hand.

An image's text can point the reader at what it describes: a `<PhotographLink>` around a few words opens the viewer showing just what the sentence mentions, such as one object, some stars, or a trip to an object.
The reader can look, close the viewer and keep reading where they were.
Use it only where the text describes something the reader can find in the photograph, a few times in an entry at most and once for each thing, so the text doesn't turn into a tour.
The link's words say what it shows, as any link's do.
What a link can show, and how to write it, is under "Links from an image's text" in [`viewer.md`](viewer.md).

An astrophotography image can also list three to seven things worth finding in its photograph, chosen by hand, each with a line on why.
A photograph holds thousands of stars that look alike, so a reader who clicks around at random rarely meets the interesting ones.
The page has only one link to the list, after the text, since the list means little away from the photograph; the rest is in the viewer.
It isn't a scripted tour, which would set the reader's pace and take the photograph out of their hands.
How it works, and how to choose what goes in it, is under "Worth finding" in [`viewer.md`](viewer.md).

### The finder chart

Under the section's lines, a finder chart closes in on the photograph in two numbered panels.
The photograph's frame, and its name beside it on the first panel, are in the accent color wherever they appear, and nothing else is.
The first is the sky as it looks facing south, or north, on the evenings the photograph is highest, above the dusk sky's low hills, with the compass points on the ground: the bright stars by name, the patterns people know and the ones near popular photographs, and the photograph's frame, drawn to scale but never smaller than a speck, inside a small square numbered 2, as an atlas marks an enlarged inset.
The frame is filled faintly and cut out of the lines behind it, and the photograph is named beside it in the frame's color, as an atlas names an object, since at true scale the frame is small enough to miss.
It names a pattern when most of it is in view, and always names the one "Finding it" starts from, so the reader knows what to look for.
The second is that area enlarged, adding every star the eye can see from a dark site, with the photograph in its frame printed as a negative.
It stretches to take in the star or pattern "Finding it" starts from when that isn't too far, and otherwise names it at the panel's edge with an arrow pointing toward it.
Both panels are the same way up as the sky looks on those evenings: north up and east to the left facing south, and the other way round facing north.
Stars are drawn in ink like the rest of the paper, small enough that the brightest don't outweigh the photograph, with names in italic like a printed star atlas.
Pointing at a name, or at the star or lines it names, highlights them together, and tapping either does the same on a phone.
A name for a group of stars highlights every star of the group that the panel draws, so "Pleiades" lights up the six stars most people can see there, not only the brightest one its name sits beside.

For an image with a 3D view, a small scrap of night paper by the first panel's caption, "Travel there in 3D", opens the 3D view on that same sky at night and travels in to the photograph, ending at the view from Earth.
It's there because a still chart shows where the photograph is, but closing in from the whole sky to the photograph shows how small it is and how it sits among the stars the reader knows.
The trip takes the second panel's place, so for these images the second panel shows only to readers who prefer reduced motion, have JavaScript turned off, or whose browser can't show the 3D view.
The scrap is hidden for those readers, since the trip is all motion or can't run, and they get both still panels instead.

### The observation log

The observation log starts with what most readers care about and ends with what only photographers care about: first the total exposure, then how long each filter took, then the moon on each night, then the details, such as the equipment.
The total exposure is its headline, as a short line such as "20 h 12 min gathering light", since that's the number that means something to anyone.
Under it, a sentence compares it with the tenth of a second over which the eye gathers light, for anyone who wonders why the photograph shows so much more than they could see.
It's rounded to one figure, since estimates of the eye's time run from a twentieth to a fifth of a second.
A note on the sentence says what the comparison leaves out: it compares only time, while the telescope's opening and the camera's sensor also gather far more light than the eye.
An image has a subtitle only when there's something to say that the line on what it shows, the details and the observation log don't already cover, rather than a stock line such as how many nights it took.

### The 3D view

An astrophotography image can also have a 3D view: from the viewer, the reader travels from Earth toward the photographed object through the real stars in front of and behind it, placed at their distances from Gaia.
It is an addition on top of a page that works without it.
The photograph, its text and the plain viewer stay as they are, and the 3D view's code loads only when it is opened.
A bar under the photograph opens the viewer straight into it, since the 3D view is easy to miss behind the viewer's button.
The bar belongs to the photograph rather than the heading, since the 3D view is a way of looking at the photograph.

The 3D view shows only the sky in the photograph and a little way past its edges.
On a screen of a different shape, such as a phone held upright, the photograph fits the width and leaves dark sky above and below it, with no nebula and no stars.
This is a known limit, and it's left that way on purpose.
Opening partway in would hide it but break the promise that the view from Earth is exactly the photograph.
Fetching stars farther out would put stars in that dark sky, but the image's star data would be more than twice the size, and the nebula would still stop at the photograph's edge.

### Every page

Every page has the same header (name, then WRITING / PHOTOGRAPHY in mono labels, and RECORDINGS once there is one) and the same footer: a line broken by the moon's eight phases with today's marked, then the place and a link to the archive.

## 4. Visual rules

**Type:** EB Garamond for text and headings; IBM Plex Mono for labels, dates, captions and navigation.

**Drawings on the sky and on paper:** the sky is the world, and paper is where things about it are written down.

- Things in the world, such as the hills, the reeds on them and the moon in the footer, are drawn on the sky as filled shapes and silhouettes, without outlines or shading lines.
- A recording's landscape is on the sky too, in light, because sounds belong to the world and it moves as they play.
- Drawings on paper are line work in the text color, shaded in fine diagonal lines like the moon's, and each one records something real: an entry (its glyph), a date (the moon) or an observation, such as where a photograph is in the sky.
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
  On a recording's page and in its viewer it is the sky behind the landscape, for a recording that has one.
  The list of recordings can show several of these skies, since each is small and inside a frame, like a photograph of one.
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
