# The viewer and its 3D view

What an image's photograph does once the reader opens it, and why.
Where the code lives is in [`architecture.md`](architecture.md), and the words it uses are in [`glossary.md`](glossary.md).

## Opening the viewer

The photograph opens in the viewer, the one place the site needs JavaScript to work as intended; without it, the photograph links to its full-size file.
Pinching inside the viewer never zooms the page, so the viewer's controls can't end up off screen.
The rest of the site can still be zoomed as usual.
On a page that was already zoomed in, the viewer is laid out at the size of the whole screen and shrunk to the part of the page on screen, so it looks the same as on a page that isn't zoomed; its scripts measure pointers in the stage's own pixels for this reason.

An image with star data adds a "3D" button that switches the viewer to its 3D view, and a "View in 3D" bar under the photograph, inside its outline, that opens the viewer straight into it.
The button has a switch before its name, like the "Labels" button, since both turn something on and off.
Browsers without WebGL2 don't offer the 3D view.

## Hints and keys

A short hint at the bottom of each view lists what the reader can do there, such as "Scroll to zoom · drag to move", worded for a mouse or for a touch screen.
It fades in and rises a little once, then holds still, so it's noticed without moving over the photograph the whole time.
Each action fades out of the hint once the reader has done it, so the hint works as a short tutorial: it shows what's left to try, and never needs closing.
Pinching and double-tapping count as scrolling, since they zoom the photograph or travel as a scroll does.
"Drag to move" shows only while a drag can move the view: on the photograph once it's zoomed in past the whole of it, and in the 3D view once the reader has traveled past the stars and the photograph is larger than the stage.
A drag that moves nothing doesn't count.
The viewer remembers what the reader has done, so on a later visit the hint lists only what's left, and an action learned in one view counts in the others: traveling on the trip in from the ground leaves it out of the 3D view's hint.
A hint shows on three visits at most, so an action the reader never needs, such as choosing a star, doesn't stay for good.
The trip has a hint of its own, since dragging does nothing there and names are what the reader can choose, and the 3D view's hint waits until the reader reaches Earth.
On the trip, the hint sits above the compass points, so it doesn't cover the direction the reader faces.

On a screen with a mouse or trackpad, a "Controls" button in the bar opens a card that lists what the mouse and the keys do in the view that's showing, in a section for each.
Once the hints have gone, the card is where a returning reader finds them again, such as scrolling to travel or clicking a name on the trip.
It leaves out what does nothing where the reader is, such as dragging or the arrow keys on the trip.
Shift and ? opens it too; the card names Shift, so the reader doesn't have to work out how to type a ?.
Escape or clicking elsewhere closes the card.
Phones don't show the button, since they rarely have keys.

## Labeling the objects in the photograph

An image whose entry lists other objects in the photograph adds a "Labels" button to the viewer, which labels them in both views, in the same style as on the page: a ring around each at the size and angle SIMBAD lists, with a short line up to its name.
The objects are harder to spot than stars, and less obviously something to click, so the labels show what's there and what can be chosen.
They're off by default, so the photograph is seen first without marks over it, and stay on when the reader switches between the photograph and the 3D view.
The button has a switch before its name that slides across and fills while the labels show, since its accent color alone could read as decoration rather than as "on".
A name goes above its ring, centered on its line; where that would take it off the photograph or over another name, it starts or ends at its line instead, and failing that it goes below the ring.
A name with no room anywhere is left out, and shows only while its ring is pointed at or chosen, so crowded objects don't hide each other's names.
The chosen object's name is placed first, then the largest objects' names.
Zooming in on the photograph enlarges the rings with it, but the lines and names stay the same size on the screen, so the names are placed again at each zoom and find more room as the reader zooms in.

Clicking or tapping a labeled object on the photograph, or its name, opens the same panel the 3D view uses, describing the object; its ring is drawn as strongly as a chosen star's, and its name turns the accent color, as it does while it's pointed at.
A tap waits for the moment a second tap would take, so a double tap that zooms in doesn't also choose the object under the finger.
A click still chooses an object a few pixels outside its ring, and a tap further out, since a fingertip covers more than a mouse pointer; both reach as far as they do in the 3D view.
Its name is a button, so a keyboard reader can choose it too.
Clicking elsewhere on the photograph, Escape or the panel's close button deselects it, and an object stays chosen when the reader switches to the 3D view or back.
Only an object whose label shows can be chosen on the photograph, since without labels nothing shows the reader it can be.
In the 3D view, the labels follow the objects as the reader travels, except on the trip in from the ground, where the photograph is a small patch of the sky.

The labels also ring the galaxies far behind the photographed object that show in the photograph, which `npm run catalog` finds and saves in the entry's `behind.json`.
A photograph can show dozens, so they get rings but no names, and each is named only while it's pointed at or chosen; its name takes no room from the others'.
A ring is drawn at least as wide as a few pixels of the screen, so a galaxy only a few pixels across still gets one.
In both views, every object's ring is drawn a few pixels of the screen outside its outline, so its line, thicker when chosen, lies in the sky around a small galaxy rather than over it.
The outline isn't a hard edge anyway, since a galaxy fades into the dark, and a fixed gap leaves large objects' rings looking the same.
Its panel leads with how long ago we see it as it was, compared with the photographed object, since that's what makes a smudge a few pixels across worth a look.
The years are rough, since a galaxy's own motion adds to its redshift and how fast the universe expands is still uncertain, so the panel and "In the sky" say "roughly".
They stay in the viewer: the page's preview of the labels shows only the objects the entry lists.
The search can't tell a galaxy that reads as one from a dot like a faint star, or from a signature in the corner, so in the dev server the panel of a galaxy behind has a "Doesn't show" button, in either view.
The 3D view is the easier place to judge one, since the reader can come closer, and the stars are drawn apart from the photograph, so a star at the spot doesn't pass for the galaxy.
It marks the galaxy hidden in `behind.json`, and the built site leaves it out; the dev server still draws it, with a dashed ring, so "Shows after all" can bring it back.
Running `npm run catalog` again keeps the galaxies hidden.
SIMBAD lists no size for many small galaxies, so the search takes their size, shape and angle from the Sloan Digital Sky Survey, scaled to match SIMBAD's sizes for the galaxies both measured.
Its panel says the size is estimated from SDSS.
The search leaves out a galaxy whose radius SDSS couldn't measure, since SDSS gives a stand-in radius for it.
It also leaves out one SDSS's size would make more than 250,000 light-years across, which is SDSS measuring a faint galaxy with the sky around it, or a piece of a nearby one; SDSS's flags don't tell those apart from good measurements.
A galaxy with no redshift is left out, since nothing says how long ago we see it, so a smudge without a ring may still be a galaxy.
In the dev server, Alt-clicking the photograph in either view says where that spot is on the sky, with a link to what SIMBAD lists within 30″ of it.
The 3D view is the better place for it, as it is for hiding a galaxy, since a smudge there isn't lost among the stars.
They're too small and faint to travel to, so the 3D view marks them on the photograph, as it does the listed objects, and the journey still ends at the photographed object.

To label a new image's photograph:

1. Give the entry its plate solve, and the photographed object's `simbad` name and `distance`.
2. Run `npm run catalog -- <the entry's folder>`.
   It lists other objects in the photograph the entry could add under `others`; add any worth naming and run it again.
3. In the dev server, open the viewer with "Labels" on and go through the galaxies behind, hiding any the photograph doesn't really show.
4. Run the builds, which leave the hidden galaxies and the dev tools out.

## What the 3D view shows

The 3D view places the starless photograph, flat, at the object's distance, and each star along the line through its pixel, at its own distance, so the view from Earth shows every star where the photograph has it.
At Earth it shows the photograph with its own stars, and as the reader leaves, it fades to the starless photograph with the stars drawn over it.
Where the reader is says how far the fade should have gone: it's complete before the photograph's stars and the drawn ones have moved a pixel apart at the stage's corners, which is within a few light-years of Earth.
The photograph's stars move outward as the photograph grows, while the drawn stars move as their own distance says, so a fade that ended later would leave each star showing twice, a few pixels apart, wherever the reader stopped.
The pace is set by whichever is nearer, the photograph or most of the stars, so a galaxy far beyond every star fades as quickly.
The fade itself takes half a second, however quickly the reader leaves, so it's seen rather than snapping.
While it runs, a star can show twice for a moment, but it's over before one turn of the wheel stops gliding, so wherever the reader stops, no star shows twice.
How brightly and widely a star is drawn was matched by eye to the stars on the Rosette's photograph.
Other photographs show the same star differently: the California Nebula's, taken through narrowband filters alone, with each pixel spanning more than three times as much sky, shows a magnitude-13 star with about an eighth of the Rosette's light, packed into fewer pixels.
So each photograph's stars are measured against its starless version, and its stars are drawn brighter or fainter, and wider or narrower, by how they compare with the Rosette's.
Without that, the drawn stars would swamp the California Nebula as soon as the reader left Earth, and those the reader passes would swell into glows much larger than the Rosette's.
A star the reader comes closer to brightens by the true amount, not compressed as the photograph's stretch compresses the differences between stars, and it swells into a wide glow made from the light it has gained, so from Earth the stars still match the photograph.
The glow is sized in pixels of the screen, so it's as large on a phone as on a wide screen.
Because the view is as narrow as the photograph, most stars leave the stage before the reader comes much closer to them, so only the few the reader passes close by grow large.
Stars are drawn only over the photograph, since the dark beside it is sky that wasn't photographed.
The star data reaches a little past the photograph's edges anyway, because stars further away than the photograph move across it more slowly than it grows, so stars from just past its edges come over it as the reader travels.
A chosen star is drawn wherever it is, even when keeping it on the stage takes the view past the edges.

## Traveling

The slider under the stage covers distance from Earth in even steps of light-years, while scrolling and the keys travel faster far from the photograph and slower near it.
Clicking the slider, or pressing Home or End, glides there at a steady pace, as if the reader scrolled there quickly, rather than cutting to it, so a long jump still shows the way it covers.
Dragging the thumb glides too, so the view trails a quick drag rather than rushing the trip in from the ground.
A glide goes more slowly on the trip in from the ground, where the view turns and narrows at once, taking three seconds for the whole trip; past Earth it takes at most about two and a half seconds, plus the pause at Earth.
Dragging moves stars a short way ahead of the reader as far as the pointer moves, and stops at the photograph's edges rather than stretching past them, unless a chosen star needs the view to go past them (see below).
Pinching travels the same number of light-years each time the fingers spread twice as far apart, and the same distance back each time they come together by as much, so the whole way takes a dozen or two pinches in either direction.
Near the photograph, where that distance would make the photograph grow suddenly, each pinch travels less, so the photograph grows by the same modest amount each time.
After a quick drag or pinch, the view keeps moving at the speed the fingers left it and slows to a stop, as a flicked page does; touching it again stops it.
The slider stops as close as the reader can come, and the scale it sits on runs a little further, past a mark at the photograph's true distance, so the reader can see how far short of the photograph they stop.
Past that mark, the scale leaves room for the range of a chosen star behind the photograph, but it never runs past the furthest star, so for a galaxy, with no stars behind it, the scale ends at the photograph.

A galaxy is so far beyond every star that, paced by its distance, the first scroll would pass them all at once, and the slider would hold them in its first fraction of a percent.
So for an object at least four times as far as the photograph's stars end, the way passes the stars first, paced by their own distances, in about 50 turns of the wheel.
The stars end where all but the furthest 1% of them have been passed, measured on each photograph, so the same rule fits a galaxy and a far-off cluster of our own galaxy's stars, such as NGC 2419.
The few turns after that cross the empty space between the stars and the galaxy, with the distance from Earth climbing quickly and nothing on the stage changing but the galaxy beginning to grow.
From there it's paced as the way to a nebula is, so the galaxy grows as slowly as a nebula does.
Pinching follows the same stretches, about a dozen pinches through the stars and the rest as for a nebula.
On the way to a galaxy, the scale gives the stars its first 40%, in even light-years, then shows a break and runs on in much larger even light-years to the galaxy.
When the entry says the object is another galaxy, the stars' part is labeled "Milky Way", so the reader knows they're passing our own galaxy's stars, not every star there is: the galaxy ahead is made of stars too.
The rest is labeled "Intergalactic space", shortened on a phone to "Intergalactic", so the two labels don't run together into one phrase.
Strictly, the Milky Way's sparse outskirts reach a few times further than the break.
The break is where all but the furthest 1% of Gaia's stars in that direction end, so the last few are passed after it.
But the labels tell the story the reader needs: our galaxy, then empty space, then the galaxy they're traveling to.
On the way to a far-off cluster of our own galaxy's stars, the break shows without labels, since the space past the stars is still our galaxy's.
The break hides under the thumb as the thumb passes it, and both labels hide while a chosen star's range is drawn under the scale.
The labels are hidden from screen readers, so the slider's value says instead whether the reader is among the Milky Way's stars or in intergalactic space.
The scale keeps the same layout for the whole way, so the thumb only ever moves away from Earth as the reader does, and the break shows that each light-year past it takes up far less of the scale.
Past a million light-years, the distance is written in millions, as "1.3 million light-years", so the change from thousands to millions is easy to notice.
It always has a tenth, as "12.0 million", so the words keep their length while the reader travels.
Among the stars, the reader can't move sideways, unless a chosen star needs it: a pixel of the photograph spans hundreds of light-years sideways that far away, so the slightest drag would sweep the stars across the stage, while the galaxy wouldn't move at all.
A chosen star's range is drawn under the scale as it is over the photograph, faint behind it.

## Choosing a star

A star the reader chooses is found by working out where each star is on the screen in the script, since WebGL can't say what was drawn where.
A chosen star's ring goes around the part of its light that's bright enough to notice against the nebula, which is also the part a click or tap chooses it by, rather than its faint edge, which reaches much further.
Its marks are drawn in an SVG over the canvas rather than in WebGL, so they stay the same size on the screen.
A dashed line runs through the star over the range of distances it probably lies in.
The dashes stop a few pixels short of the ring, so the ring stands clear of them, and up close a long dash that crosses the ring still shows on both sides of it.
A dash that runs past the reader is drawn from just ahead of them.

The panel that describes it takes room from the stage rather than covering it: it slides open under the stage on a phone or on a screen held upright, such as a tablet, and beside it on other screens.
As the stage gets smaller, the view moves sideways to keep the chosen star on the stage.
Near a star by the photograph's edge, that can take the view past the edge, where the stage shows dark, as it does beside the photograph at Earth.
The view goes only as far past the edge as keeping the star on the stage needs, and dragging stops there too.
When the reader closes the panel or chooses a star that doesn't need it, the view glides back inside the edges.
At Earth the view never moves, so the photograph always looks as it was taken.

Beside the stage, the star's details are always shown below the summary.
Under the stage, the panel has two heights: the summary alone, with the top of the details fading out below it, or the details too.
The reader drags or taps the bar at its top to move between them, or drags the bar down to close the panel.
Tapping the faded details below the summary also shows them.
Keyboard and screen reader users reach the details by moving into them, which makes the panel taller.
It stays as tall as it was when the reader chooses another star, and goes back to the summary alone when the reader closes it or drags, pinches or scrolls the view.

## Choosing another object

The other objects the entry lists in the photograph, such as the galaxies around the Pinwheel, can be chosen the same way as stars, by pointing, clicking or tapping, or with N.
A chosen object's ring is an ellipse at the size and angle SIMBAD lists for it, so it grows with the photograph as the reader travels toward it, and is never narrower than 8 pixels, so a small one can still be pointed at.
Its tag gives its name, and it has no dashed line, since it lies on the photograph rather than at a distance of its own in the 3D view.
A chosen star's or object's tag is drawn the same way as an object's label, in the accent color, and goes above the ring, or below it when the star's dashed line runs upward, before the other objects' names are placed.
Where a star's light and an object overlap, the pointer chooses the star, since the object is larger and easier to choose elsewhere.
N goes through the objects on the stage in the entry's order before the stars, since there are only a few of them.

The panel gives the object's kind and name, and how far away it is compared with the photographed object, such as "About four times as far away as the Pinwheel Galaxy: 87 million light-years. It only looks close to it from here."
Its details leave out the section on how well a star's distance is known and what Gaia measured, and give what SIMBAD lists: the object's size on the sky, its real size and its distance, as the middle of how many measurements, with a link to the object there.

## What the panel says

The panel's sentences are worked out from the star's measurements, so stars with the same measurements are always described the same way.
The tests beside the code (`star-description/*.test.ts`) state each rule below as named examples, with the cases this section leaves out.

The summary gives the kind of star SIMBAD lists it as, how far away it is, and at most one more sentence.
How far the star is in front of the photographed object or behind it is rounded no finer than the object's distance is known, taken as to two significant figures, so 100 light-years for the Rosette's 4,600; a star closer to the object than that may be as far away as the object itself, and the summary says so.
In front of a galaxy, it says the star is in our own galaxy, the Milky Way, not in the photographed one, instead of how many light-years in front of it the star is: the galaxy's distance is known only to within a million light-years or so, so that number would claim far more than anyone knows.
When Gaia's parallax of a star is smaller than its own uncertainty, the details say its distance is an estimate from how stars are usually spread in that direction, and only then that its measurements fit a single star poorly, if they do, so a guess never reads as a measurement.
That sentence says how Gaia saw the star's brightness change, if it did.
Otherwise, for an O star, it says how hot the star's spectral type says it is, and for any other star, that it's hot, or may be.
A star with a name in the IAU's catalog of star names, the list the sky charts name stars from, is called by that name, so Menkib is called Menkib in the 3D view as on the charts, even though SIMBAD's main name for it is ξ Per.
That list names only stars brighter than magnitude 4, as the charts do, and SIMBAD's other proper names aren't used this way, since some are other spellings, such as Menkhib, and some aren't names of stars, such as Rosette HH1.
Otherwise the summary calls a star by its name in SIMBAD, such as HD 46150 or V578 Mon, instead of "this star", unless it's a name no one would say aloud.
Those are names built from the star's position, such as 2MASS J06342465+0449296, survey numbers, such as Gaia DR3 3131777319158582272 or TYC 141-897-1, and numbers from one paper's own list, such as [BNM2013] 66.04 394.
When a star's main name in SIMBAD is one of those, the summary calls it by the best of its other names in SIMBAD that people use when they write about it, if it has one, and the details still give the main name under "Known as", so the star can be looked up by it.
The best is a proper name, then a Bayer or Flamsteed name, such as 12 Mon, then a variable star's name, such as V578 Mon, then an HD number, then a star's number in a cluster's catalog; among names of the same kind, it's the shortest.
Names from catalogs that list millions of stars by number, such as TASS4 663391 or PPM 150693, aren't names people use, so a star with only those is still called "this star".
So IRAS 06291+0456, which SIMBAD also lists as NGC 2244 131 and NGC 2244 PS 151, is called NGC 2244 131.
The script that fetches the stars chooses the IAU name or that other name and saves it with the star's details, so the panel doesn't have to fetch all of a star's names.
SIMBAD writes the Greek letter of a Bayer name in Latin letters, as in ksi Per or pi.03 Ori, and the heading writes it in Greek, as ξ Per or π³ Ori.
The details then give SIMBAD's spelling under "Known as", since SIMBAD's search doesn't take the Greek letter.
A star numbered in a cluster's catalog, such as NGC 2244 173, is called by that name rather than "star 173 in NGC 2244", because Gaia puts many of the stars in those catalogs well in front of the cluster or behind it.
An object SIMBAD lists as a galaxy, or possibly one, is described that way, unless Gaia measured a distance that puts it inside the Milky Way.
When the summary says an object isn't a star, or may not be one, because SIMBAD lists it as a galaxy or Gaia classifies it as a galaxy's bright center, it says nothing more about it.

Gaia puts O stars far too cool, so when the summary gives the temperature from the spectral type, the details leave out Gaia's.
For other stars, the summary calls a star hot only if Gaia's temperature is at least 10,000 K across all of its likely range.
Gaia's two fits of a star's temperature sometimes disagree, often because dust in front of a hot star makes it look like a cooler one.
Then the details give both, saying they're two estimates that disagree.
If the hotter estimate is at least 10,000 K, the summary says the star may be hot, though the estimates disagree.

The details are grouped by where they come from: how well the distance is known, credited to Bailer-Jones et al.; what Gaia measured, with a link to the star in VizieR, credited to ESA/Gaia/DPAC; and, for a star SIMBAD lists, what SIMBAD lists, with a link to the star there, credited to SIMBAD.
Each credit links to its license, since Gaia's and SIMBAD's licenses ask for that wherever their data are shown.

## The trip in from the ground

For an image whose "In the sky" section has a first panel, the 3D view can start a little before Earth, on the ground, looking at the sky that panel shows: the same facing, latitude and way up, with the same hills, patterns, names and compass points, but on the night sky rather than paper.
A scrap of night paper beside that panel's caption, "Travel there in 3D", opens the viewer there.
The trip takes the second panel's place, so that panel shows only when the trip can't: for readers who prefer reduced motion, without JavaScript, or in a browser that can't show the 3D view.
From the ground the reader travels in as they travel anywhere else, by scrolling, pinching or the keys, and the trip closes in on the photograph's frame and ends exactly at the view from Earth, where the travel through the stars continues.
The whole trip happens at Earth: the view only narrows, from the open sky down to what the telescope saw.
So the slider gives the trip its own stretch at the start, drawn as a wedge narrowing to a telescope, rather than a stretch of distance, and the distances start at the telescope.
The slider moves evenly through the trip, and Home goes back to the ground.
Traveling in stops at Earth for half a second, so the photograph exactly as it was taken registers before the stars start passing; only a link to a view past Earth goes straight there.
The photograph shows inside its frame the whole way, however small, so the reader always sees what they're closing in on rather than an empty outline.
So the reader sees where the photograph is in their own sky before seeing it up close, and the first panel and the 3D view become one movement rather than two separate pictures.

The trip only zooms and turns, so the view from Earth is still exactly the photograph.
The first panel's view is drawn so that, near the photograph, it is the photograph's pixels zoomed and turned, which is why zooming into it can arrive exactly at Earth without a jump.
A photograph that is mirrored on the sky can't be reached by zooming and turning, so it gets no trip.
Neither does a photograph that never climbs higher than 10° above the horizon at the site's latitude, since the first panel would be mostly hills.

The panel's lines, stars and names stay as the trip closes in, and leave by moving off the stage, so the sky around the photograph never thins out on its own.
They fade only at the very end, once the photograph nearly fills the stage, since the view from Earth shows nothing beside the photograph.
Lines and names stop at the photograph's frame, so they never cover it.
A star's name keeps the same distance from its star as on the panel, so it stays beside the star however large the sky is drawn.
When the panel has no room to name the star "Finding it" starts from, the trip names it beside the star itself, once it has drawn the sky large enough to make room.
As it closes in, the view leans toward the star "Finding it" starts from, so that star and the photograph stay on the stage together for as long as they fit.
The lean grows and fades with the zoom alone, so the view drifts along one smooth curve rather than aiming at one framing and then another.
It turns the sky only once the hills and that star have left the stage, so the ground never tips and directions such as "below Betelgeuse" still match what the reader sees.
It finishes turning before the photograph fills much of the stage, so the reader arrives at it the right way up.
When that star is so close to the photograph that it would stay on the stage almost to the end, the trip turns anyway, since by then the reader has found the photograph.
Midway, the trip passes through the close-up's area, so it shows what the close-up shows by the time the stage takes that area in.
Fainter stars come in steadily from the start, so the trip has every star the close-up shows when it gets there, rather than an empty stretch between the two panels.
The close-up's star names that the first panel doesn't have fade in as the trip reaches its area, except names of stars on the photograph, which would go under it as soon as it grows, each on the same side of its star as on the close-up, and as large as the close-up writes them when it fills the stage's shorter side, so they're readable on a phone.
A name with no place on the first panel can slide under the photograph as the photograph grows, so it fades out as the frame reaches it rather than showing cut off.
Stars over the photograph fade as it grows, since the photograph shows its own.
On a phone or a screen held upright, the first panel starts at least 70% of the stage's height, cut off at its sides around the photograph, rather than as a strip across the bottom of the stage with tiny names.
The trip gives up showing the whole panel there, since a chart that small can't be read anyway.
If the sky above the first panel still runs out before the stage is filled, the trip shows more ground below the hills instead of empty space above the sky.
While on the ground, the distance scale says where, which way and when the reader is looking, such as "From Oklahoma, facing south on February evenings", rather than a distance.
On phones it leaves out "From Oklahoma", so the label fits on one line; the first panel's caption already names the place.
Pointing at a name, or at the star or lines it names, highlights them together, as on the finder chart on paper, for as long as the sky is drawn; a tap or click keeps them highlighted until the reader taps or clicks somewhere else.
The trip draws its lines, stars and names, and their highlights, from the same widths and colors as the paper chart, so a change to one changes both.
The 3D view's own stars can't be pointed at or chosen on the trip; choosing one with the keys takes the reader to Earth first.
Traveling back onto the trip deselects a chosen star or object and closes its panel, since the photograph is too small there to show where it is, and the trip's address doesn't keep it.
Dragging doesn't move the trip, and its hint says what the reader can do there instead: travel, and choose a name.
On the way to another galaxy, the scale's "Milky Way" and "Intergalactic space" labels wait until Earth, since the trip comes before any of the distance they label.

The trip is all motion, so a reader who prefers reduced motion doesn't get one: the scrap isn't shown, and the 3D view starts at Earth, as it does without a trip.
They get both panels of the still finder chart instead.

## The address

While the viewer is open the address ends in `#photograph`, so the back button closes it and a link with that ending opens it.
The 3D view's address ends in `#3d` instead.
Once the reader leaves Earth, the address also says where they are, such as `#3d?ly=3270&ra=98.0123&dec=4.9061` (light-years from Earth, then the right ascension and declination of the middle of the view).
A star the reader has chosen adds its own right ascension and declination, such as `&star=98.11234,4.71556`.
A chosen object adds the name the entry lists it under instead, such as `&object=NGC%205474`.
So a copied address or a link in an entry's text opens the 3D view at that place, with that star or object chosen.
An object chosen on the photograph is named the same way, such as `#photograph?object=NGC%205474`.
With the objects labeled, either view's address ends in `labels`, such as `#photograph?labels` or `#3d?ly=3270&ra=98.0123&dec=4.9061&labels`.
On the trip in from the ground, the address ends in `#3d?sky` on the ground, and says how far through the trip the reader is once they've started, such as `#3d?sky=0.4`, from 0 on the ground to 1 at Earth.
