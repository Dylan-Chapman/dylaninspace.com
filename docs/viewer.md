# The viewer and its views

What an image's photograph does once the reader opens it, and why.
It covers the photograph, the 3D view and the side view, which readers see called "Distances".
A recording opens in a viewer too, with the same bar and the same way of filling the screen; what the reader can do in that one is in [`spec.md`](spec.md).
Why the site has each of them is in [`spec.md`](spec.md), where the code lives is in [`architecture.md`](architecture.md), and the words it uses are in [`glossary.md`](glossary.md).

## Opening the viewer

The photograph opens in the viewer, which needs JavaScript; without it, the photograph links to its full-size file.
The viewer first shows the photograph the page already loaded, then loads a copy only as large as the zoom needs, and a larger one each time the reader zooms in past what the one showing can resolve.
A full-size photograph can be tens of millions of pixels, so most readers, who never zoom that far, never download it.
The photograph zooms to five times its actual size, to look closely at a small star, though it shows no more detail past its actual size.
The build makes copies 2048, 4096 and 8192 pixels on their longer side, leaving out any that would be nearly as large as the photograph itself.
The 3D view picks from the same copies: the photograph with its stars only as large as the screen, and the starless one as large as the reader's GPU can hold.
Pinching inside the viewer never zooms the page, so the viewer's controls can't end up off screen.
The rest of the site can still be zoomed as usual.
On a page that was already zoomed in, the viewer looks the same as on a page that isn't zoomed; its scripts measure pointers in the stage's own pixels for this reason.

An image with star data adds a 3D view to the viewer, and a "Travel there in 3D" bar under the photograph, inside its outline, that opens the viewer straight into it.
The bar is hidden without JavaScript, and in browsers without WebGL2, which don't offer the 3D view.
An image with a side view adds it in the same way, with a "See how far apart they are" bar beside "Travel there in 3D".
The two bars sit side by side when the photograph is wide enough for each label to fit on one line, and are stacked otherwise, so they always look alike.
Each bar says what the reader gets rather than how the view is drawn, since both views are in depth: the side view shows at a glance how far apart things are, and the 3D view travels among them.

An image with more than one view has a choice of view in the viewer's bar: "Photograph", "Distances" and "3D", joined in one outlined box, with the view showing filled in the accent color.
The reader is always in exactly one of them, so they're a choice rather than switches, unlike "Labels", which turns on and off.
Every view shows on a wider screen, so the reader can see what's there and switch in one click.
Below the `sm` breakpoint, where the bar has no room for them, the choice becomes the browser's own dropdown in the same outlined box, which phones open in their own picker.

The viewer's bars and the panel about a chosen star or object are slightly see-through, and both views go on behind them, so the photograph doesn't look boxed in.
The views fit the photograph and keep names and chosen stars on the stage between them, though, so nothing the reader needs starts out behind a bar.
The About and Controls cards stay solid, since they open over the panel and text showing through text is hard to read.
The viewer, its cards and the trip in from the ground are neutral gray rather than the site's night blue, like the rest of the Photography section, since a tint around a photograph changes how its colors look.
The 3D view's space around the photograph is the same gray as the plain viewer's, so switching between them at Earth changes nothing.

On a phone, the bar's title has a row of its own with "Close" at its end, so "Close" stays in the same place in every view.

## Hints and keys

A short hint at the bottom of each view lists what the reader can do there, such as "Scroll to zoom · drag to move", worded for a mouse or for a touch screen.
It fades in and rises a little once, then holds still, so it's noticed without moving over the photograph the whole time.
Each action fades out of the hint once the reader has done it, so the hint works as a short tutorial: it shows what's left to try, and never needs closing.
Pinching and double-tapping count as scrolling, since they zoom the photograph or travel as a scroll does.
"Drag to move" shows only while a drag can move the view, and a drag that moves nothing doesn't count.
The viewer remembers what the reader has done, so on a later visit the hint lists only what's left, and an action learned in one view counts in the others: traveling on the trip in from the ground leaves it out of the 3D view's hint.
A hint shows on a few visits at most, so an action the reader never needs, such as choosing a star, doesn't stay for good.
The trip has a hint of its own, since dragging does nothing there and names are what the reader can choose, and the 3D view's hint waits until the reader reaches Earth.
On the trip, the hint sits above the compass points, so it doesn't cover the direction the reader faces.

On a screen with a mouse or trackpad, a "Controls" button in the bar opens a card that lists what the mouse and the keys do in the view that's showing, in a section for each.
Once the hints have gone, the card is where a returning reader finds them again, such as scrolling to travel or clicking a name on the trip.
It leaves out what does nothing where the reader is, such as dragging or the arrow keys on the trip.
Shift and ? opens it too; the card names Shift, so the reader doesn't have to work out how to type a ?.
Escape or clicking elsewhere closes the card.
A key held with Ctrl, Alt or Cmd is left to the browser, so Alt and the left arrow still go back, and Ctrl and 0 still resets the page's zoom.
A dropdown or a slider that has focus keeps the keys it uses, such as the arrows.
Picking from a dropdown with a mouse or a finger gives the keys back to the view, so the arrows move it at once.
Phones don't show the button, since they rarely have keys.

## Labeling the objects in the photograph

An image whose entry lists other objects in the photograph adds a "Labels" button to the viewer, which labels them in both views, in the same style as on the page: a ring around each at the size and angle SIMBAD lists, with a short line to its name.
The objects are harder to spot than stars, and less obviously something to click, so the labels show what's there and what can be chosen.
They label the photographed object too, first and by the name the page's text calls it, such as "Flaming Star Nebula", so the reader can tell where it ends and the others begin.
On the page, where pointing at the photograph previews them, they're rings and names without buttons; touch screens have no pointing, so on a phone "Labels" and the page's link to the labeled photograph are the ways to them.
An image that lists no other objects doesn't label it, since the photograph shows nothing else to tell it apart from.
Its panel gives its own distance, rather than comparing it with itself as the others' panels do.
They're off by default, so the photograph is seen first without marks over it, and stay on when the reader switches between the photograph and the 3D view.
The button has a switch before its name that slides across and fills while the labels show, since its accent color alone could read as decoration rather than as "on".
Names are placed so that none covers another or runs off the photograph, the chosen object's first and then the largest objects'; a name with no room is left out and shows only while its ring is pointed at or chosen, unless its ring is too large to point inside, as described below.
A name also keeps off the small rings of the others when it has room to, since it would hide one, and names are always drawn over rings.
A name goes above its ring when there's room, unless the entry's `labels.json` lists it under `namesBelow`; then it goes below when there's room.
That list is for a name that would cover something worth seeing, such as the structure in the gas above a nebula's star.
When there's room neither above nor below, a name goes to the right of its ring, or else the left, with its short line turned sideways.
Once placed, a name stays where it is while there's room, and moves to a better place only once it has a few pixels to spare there, so it doesn't flip back and forth as the reader zooms or moves.
A name that runs out of room everywhere keeps its side, so the chosen one slides off the stage with its ring rather than jumping around it.
In the dev server, the panel of a chosen object or star has a "Move name below" button that adds it to that list, or "Move name above" to take it off, in either view.
If the name fits on the requested side when the button is pressed, it moves there even without the usual few pixels to spare.
The panel's dev buttons share a row marked "Dev", so they're easy to tell apart from what readers see.
The 3D view follows the same list, so switching to it at Earth, where it looks like the photograph, doesn't move the name back over what it would cover.
Zooming in on the photograph enlarges the rings with it, but the lines and names stay the same size on the screen, so the names find more room as the reader zooms in.

Clicking or tapping a labeled object on the photograph, or its name, opens the same panel the 3D view uses, describing the object; its ring is drawn as strongly as a chosen star's, and its name turns the accent color, as it does while it's pointed at.
Pointing anywhere inside a ring finds it only while the ring is small on the screen, like a button, such as IC 417's with the whole Flaming Star mosaic in view.
A larger ring covers so much of the view that pointing inside it is looking around, so it's chosen by its name, and a click inside it deselects, as a click elsewhere does.
In the 3D view, a click on any object's name chooses it, even over a star, since a nebula full of stars, such as the Tadpoles, would otherwise find a star under almost every click.
So its name always shows, even for a galaxy behind and even with no room clear of the other names, since otherwise the pointer couldn't choose it.
A tap waits to be sure it isn't a double tap, so zooming in doesn't also choose the object under the finger, and a tap reaches a little farther than a click, since a fingertip covers more than a mouse pointer.
Its name is a button, so a keyboard reader can choose it too.
Clicking elsewhere on the photograph, Escape or the panel's close button deselects it, and an object stays chosen when the reader switches to the 3D view or back.
The side view doesn't show what's chosen, but it keeps it for when the reader goes back to the photograph, so a quick look at the side view loses nothing.
Only an object whose label shows can be chosen by clicking or tapping the photograph, since without labels nothing shows the reader it can be.
A link in the image's text can choose one while the labels are off, and then its ring and name are the only ones that show.
A link can also show several objects, the galaxies behind or some stars together, with none chosen, for a sentence about more than one of them.
A link to the galaxies behind chooses the galaxy instead when there's only one, since a lone unnamed ring is easy to miss.
Only their rings and names show, and clicking one chooses it and keeps the others showing, so the reader can go through them one by one; deselecting leaves them all showing.
Turning the labels on labels every object over what the link shows, and turning them off again brings back just what the link shows, since the labels cover only objects and a link can show stars too.
What a link shows stays when the reader switches to the 3D view or back, and in the 3D view its stars are named as they are on the photograph, so they don't look like any other star.
In either view, while a link's group shows and the labels are off, N chooses the next of the group on the screen: its objects in the entry's order, then the galaxies behind, then its stars; Shift+N chooses the one before.
After the last one, N deselects, so the reader can see them all again before going round once more.
Otherwise, on the photograph N goes through the labeled objects, then any stars a link shows, and the 3D view goes through everything it lets the reader choose, as described under choosing another object.
The Controls card lists N for the photograph as "Choose the next marked one", whenever the photograph can mark objects or stars.
In the 3D view, the labels follow the objects as the reader travels, except on the trip in from the ground, where the photograph is a small patch of the sky.

The labels also ring the galaxies far behind the photographed object that show in the photograph, which `npm run catalog` finds and saves in the entry's `behind.json`.
A photograph can show dozens, so they get rings but no names, and each is named only while it's pointed at or chosen, or while its ring is too large to point inside.
They're usually the smallest objects, so their names are placed last and don't move the others'.
Every ring is drawn a little outside its object's outline, so its line lies in the sky around a small galaxy rather than over it, and even a galaxy a few pixels across gets one.
Its panel leads with how long ago we see it as it was, compared with the photographed object, since that's what makes a smudge a few pixels across worth a look.
They stay in the viewer: the page's preview of the labels shows only the objects the entry lists.
The search can't tell a galaxy that reads as one from a dot like a faint star, or from a signature in the corner, so in the dev server the panel of a galaxy behind has a "Hide object" button, in either view.
It's for a galaxy that doesn't show, or one that's better left out for any other reason.
The 3D view is the easier place to judge one, since the reader can come closer, and the stars are drawn apart from the photograph, so a star at the spot doesn't pass for the galaxy.
It lists the galaxy under `hidden` in the entry's `labels.json`, and the built site leaves it out; the dev server still draws it, with a dashed ring, so "Show object" can bring it back.
`npm run catalog` never writes `labels.json`, so running it again keeps the galaxies hidden.
SIMBAD lists no size for many small galaxies, so the search takes their size, shape and angle from the Sloan Digital Sky Survey, scaled to match SIMBAD's sizes for the galaxies both measured, and the panel says the size is estimated from SDSS.
The search leaves out a galaxy whose size SDSS couldn't measure or measured implausibly large, and one with no redshift, since nothing says how long ago we see it, so a smudge without a ring may still be a galaxy.
In the dev server, Alt-clicking the photograph in either view says where that spot is on the sky, with a link to what SIMBAD lists near it.
They're too small and faint to travel to, so the 3D view marks them on the photograph, as it does the listed objects, and the journey still ends at the photographed object.

The labels ring the quasars far behind the photographed object too, saved in `behind.json` with the galaxies.
They get the same rings, are named and hidden the same way, and N goes through them with the galaxies, but their panel says what a quasar is, credits the Million Quasars catalog for calling it one, and leaves out the size, since each is only a point of light.
It gives the universe's age when the light set out, as a plain fraction of its present age, rather than comparing the time with the photographed object's, since hundreds of times as far into the past is hard to picture.
The Million Quasars catalog says which of SIMBAD's distant galaxies are quasars, and one is kept only when its light rises well above the sky in the photograph and isn't lost in a brighter star's beside it.
One with a parallax Gaia could measure is left out, since it's probably a star.
A link to the galaxies behind leaves the quasars out, since a sentence about small galaxies wouldn't describe what look like stars.
Removing the stars from a photograph removes its quasars too, so the 3D view draws them back with the light of a star of the same magnitude and color.
It draws back every one whose light is missing, including those too faint for a ring and those hidden by hand, since the ring says only what's worth pointing out.
A photographed galaxy's own brightest stars are drawn back the same way, since they're gone from the photograph too, and they're too far away to be among the stars the reader passes.
Each stays at its place on the photograph and grows with it, as the galaxies behind do, rather than moving or brightening as the stars do when the reader passes them.

In the dev server, the photograph view also has an "Outlines" switch, which draws the outline of the photographed object, each of the entry's `others` and each place worth finding, to drag, resize and turn by hand.
It shows the `outline` line to paste into the entry, in the pixels the plate solve was measured in, with a button to copy it, and says whether it replaces a line the entry has or is added under the object.
The chosen outline moves when dragged by its edge or middle, or from anywhere inside it with Shift held, so a plain drag still moves a photograph zoomed in until the outline fills the stage.
Resizing it keeps the opposite side where it is, so an edge can be matched to the photograph without the others moving.
Its card can move to the other side of the photograph, since it covers the handles of an outline in its corner.

To label a new image's photograph:

1. Give the entry its plate solve, and the photographed object's `simbad` name and `distance`.
2. Run `npm run catalog -- <the entry's folder>`.
   It lists other objects in the photograph the entry could add under `others`; add any worth naming and run it again.
3. In the dev server, open the viewer with "Labels" on and go through the galaxies behind, hiding any the photograph doesn't really show.
   Move any name that covers something worth seeing below its ring.
   Where an outline from the catalog is missing or doesn't match the photograph, set it with "Outlines" and paste its line into the entry.
4. Run the builds, which leave the hidden galaxies and the dev tools out.

## Worth finding

An image whose entry lists what's worth finding has a short list of three to seven things in the photograph, each with a line on why.
It's a list the reader can go through in any order, not a tour, and nothing plays by itself.
After the image's text, a scrap of rose paper such as "Five things worth finding" opens the viewer with the list showing.
In the viewer, a "Worth finding" tab in the photograph's top right corner opens it too, since the bar has no room for another button; the tab is hidden while the list or one of its things shows.

The list opens in the panel, with everything on it ringed and named on the photograph.
Pointing at one in the list highlights its ring and name, and both stars' when it's a pair.
Choosing one takes the photograph there and opens its panel, which starts with the name the list gives it and the line on why it's worth finding.
The star or object described comes under that by its own name, unless that's the same.
Both stars of a pair stay highlighted while the panel describes the first of them, and choosing the other describes that one instead.
The panel keeps a "Worth finding" heading at its top, with arrows on either side of "2 of 5" and a "See all" button that goes back to the list and the whole photograph.
N and Shift+N go through the list as well, and Escape goes from one to the list, then closes the list.
A star or an object that isn't on the list can still be chosen, and its panel keeps "See all" as the way back.
Closing the panel ends it, wherever the reader is in it, and stops the photograph or the flight on the way to one; the way back to the whole photograph goes on.

The photograph travels to each one rather than jumping, so the reader sees where it is in the whole.
From the whole photograph it moves and zooms toward it in one motion, and between two distant stars it pulls back a little on the way.
It goes close enough to make out a star with some of what's around it, or until an object fills half the view, and as close as the photograph zooms for something as small as a quasar.
It takes longer to go farther, and never moves much faster than one screen's width a second, since a photograph that fills a large monitor is uncomfortable to watch when it moves faster.
Dragging or zooming stops it where it is, and with reduced motion it goes straight there.
A sharper copy of the photograph waits until it has arrived, since swapping the picture on the way makes it stutter.
It starts loading once one is chosen, so opening the list downloads nothing more.
What the photograph traveled to stays in the middle when the stage changes size, as when the panel opens, until the reader moves it.
Choosing a star or an object any other way never moves the photograph, since the reader is already looking at it.

Some of what's worth finding is in no catalog, such as a pillar or a globule in a nebula, so the entry can outline a place by hand.
A place is ringed and named like an object, but only with the list: "Labels" leaves it out, since the labels show what catalogs list.
Its panel has only its name and the line on why it's worth finding, so the line should say what it is as well.
A pick can also link to a paper about it, such as "Paper by Li et al. (2006) ↗", or to a Wikipedia article, which matters most for a place, since it has no link from a catalog.

In the 3D view, choosing one flies the reader there instead.
They fly about two-thirds of the way to a star, so it brightens and stands out from the stars around it without rushing at them.
A pair that only looks close from Earth pulls apart on the way, and one that belongs together stays together; the reader stops while both are well inside the stage.
For a star about as far as the photographed object or behind it, they stop before the photograph blurs, and for an object, once it fills two-fifths of the view.
The flight moves and closes in as one motion, pulling back a little between places far apart, as the photograph does; it sets off and arrives gently, and takes between about three and eight seconds, slow enough to be comfortable on a large monitor.
Scrolling, dragging, pinching, the slider or a key takes over from it, and the view slows to a stop rather than halting.
A single turn of the wheel leaves the flight going, and so does what's left of a scroll that began before it, so only a second turn soon after takes over.
Stars right beside the reader dim during a flight, so one doesn't flash as the reader backs away from it or passes it.
"See all" and Escape fly back to Earth, where everything on the list is ringed on the whole photograph, and traveling back onto the trip in from the ground closes the list.
The list is the same as the photograph's, places included, since a place lies on the flat photograph just as a galaxy does.
Only something made of both a star and what's around it is left out, such as a jet from a young star: the starless photograph shows the jet without its star, and flying toward it pulls the two apart.
The entry marks it, and the 3D view counts only the rest.

Switching between the photograph and the 3D view keeps the list and what's chosen from it, or goes back to the list from something the 3D view leaves out.
The side view keeps it for when the reader goes back.

To choose what's worth finding in a new image:

1. Add `worth-finding` to the entry, with a `name`, a `why` and a `star`, an `object` or an `outline` for each.
   Stars and objects are named as in a [link from the text](#links-from-an-images-text), and two names separated by a comma make a pair.
   For a place, turn on "Outlines" in the dev server, choose "A new place", fit it to the photograph and paste its line under the place's `name`.
   Use a place's real name only once its position is checked against a published picture or a catalog.
2. Look at the photograph before the star data: start with what draws the eye, even if the text mentions it, then add one or two unusual things the reader wouldn't have noticed.
   Pick only things the photograph shows clearly, however interesting a fainter one is.
   Two stars side by side at very different distances make a good pair.
3. Write the line to say what to look for or why it matters, in a sentence, rather than repeating the facts the panel gives.
   Check what it says about a star's color or brightness against the photograph: stars like the Sun can look blue in one.
4. Add a `paper`, with `by` for who wrote it and when and `href` for its address, only when it's about that very thing and anyone can read it, as on arXiv.
   Most picks need none.
   A star or an object already links to its own Wikipedia article when it has one; for anything else, add `wikipedia` with an article's exact title, such as one about elephant trunks for a pillar, above all when its kind is one few readers have heard of.
5. Add `photograph-only: true` for something that makes no sense without its star, such as a jet, so the 3D view leaves it out.

The build stops if a name isn't one the photograph can show, or is a star just outside it, or if the list has fewer than three things or more than seven.

## Links from an image's text

A `<PhotographLink>` around a few words of an image's text opens the viewer.
What it shows depends on what it's given:

- `<PhotographLink object="NGC 5474">` chooses one object, with its panel open.
- `<PhotographLink object="NGC 5474, NGC 5477">` shows several together with none chosen, so the reader sees them side by side and can click one to read about it.
- `<PhotographLink behind>` shows the galaxies far behind the photographed object in the same way, as rings without names.
- `<PhotographLink star="HD 46150, HD 46223">` points at stars, by the names SIMBAD gives them, on an image whose stars have details.
- `<PhotographLink trip="IC 410">` opens the 3D view on the trip to one object, for text about how far away it is.
  In a browser that can't show the 3D view, it opens the photograph instead.
- `<PhotographLink side>` opens the side view.
- With none of these, it opens the photograph with every object labeled, for text about all of them at once.

The labels stay off for a link to one or more things, so their rings and names are the only marks on the photograph, and the "Labels" button shows the rest.
The back button or closing the viewer returns the reader to the text.
Without JavaScript there's no viewer to open, so the words read as plain text.

A sentence can't start with the link, since Prettier puts a blank line before a line that starts with a component and so splits the paragraph in two.
The build stops if a link would open the viewer with nothing to show: if `object` names something the photograph doesn't label, `star` a star its details don't list, or one just outside the photograph, or `trip` an object with no trip of its own, or if `behind` or `side` is used on an image without them.

## What the 3D view shows

In the 3D view, an "About" button in the bar opens a short card that says what the view shows: the stars at their distances from Gaia, and the photograph laid flat at one distance.
Flying toward the photograph makes it look like a model of the object in depth, so the card says plainly that it isn't one, that what's behind each removed star is a guess by the software that removed it, that some stars are missing, and that a star's distance is less certain the farther away it is.
It's a button on every screen, rather than a line in the Controls card, since phones don't show that card.

The 3D view places the starless photograph, flat, at the object's distance, and each star along the line through its pixel, at its own distance, so the view from Earth shows every star where the photograph has it.
At Earth it shows the photograph with its own stars, and as the reader leaves, it fades to the starless photograph with the stars drawn over it.
The fade is finished before the photograph's stars and the drawn ones have moved a pixel apart, which is within a few light-years of Earth.
The photograph's stars move outward as the photograph grows, while the drawn stars move as their own distance says, so a fade that ended later would leave each star showing twice, a few pixels apart, wherever the reader stopped.
The pace is set by whichever is nearer, the photograph or most of the stars, so a galaxy far beyond every star fades as quickly.
The fade takes the same short time however quickly the reader leaves, so it's seen rather than snapping, and it ends before a turn of the wheel stops gliding.
How brightly and widely a star is drawn was matched by eye to the stars on the Rosette's photograph.
Other photographs show the same star differently: the California Nebula's, taken through narrowband filters with a coarser pixel scale, shows a star far fainter and packed into fewer pixels.
So each photograph's stars are measured against its starless version, and its stars are drawn brighter or fainter, and wider or narrower, by how they compare with the Rosette's.
Without that, the drawn stars would swamp the California Nebula as soon as the reader left Earth.
A star the reader comes closer to brightens by the true amount, not compressed as the photograph's stretch compresses the differences between stars, and it swells into a wide glow made from the light it has gained, so from Earth the stars still match the photograph.
Because the view is as narrow as the photograph, most stars leave the stage before the reader comes much closer to them, so only the few the reader passes close by grow large.
Stars are drawn only over the photograph, since the dark beside it is sky that wasn't photographed.
The star data reaches a little past the photograph's edges anyway, because stars farther away than the photograph move across it more slowly than it grows, so stars from just past its edges come over it as the reader travels.
A chosen star is drawn wherever it is, even when keeping it on the stage takes the view past the edges.

## Traveling

The slider under the stage covers distance from Earth in even steps of light-years, while scrolling and the keys travel faster far from the photograph and slower near it.
Clicking the slider, pressing Home or End, or dragging the thumb glides there at a steady pace, as if the reader scrolled there quickly, rather than cutting to it, so a long jump still shows the way it covers.
The thumb moves with the reader however they travel, except that it stays where they put it while the view glides there.
A glide goes more slowly on the trip in from the ground, where the view turns and narrows at once.
Dragging moves stars a short way ahead of the reader as far as the pointer moves, and stops at the photograph's edges.
Where the photograph doesn't fill the stage, the view can still move toward its sides, until an edge is where it was from Earth, so the reader can close in on something near the edge from the first scroll without seeing more of the dark beside the photograph than they did from Earth.
Pinching travels the same number of light-years each time the fingers spread twice as far apart, and less near the photograph, so the photograph grows by the same modest amount each time rather than suddenly.
After a quick drag or pinch, the view keeps moving at the speed the fingers left it and slows to a stop, as a flicked page does; touching it again stops it.
The slider stops as close as the reader can come, and the scale it sits on runs a little farther, past a mark at the photograph's true distance, so the reader can see how far short of the photograph they stop.
Past that mark, the scale leaves room for the range of a chosen star behind the photograph, but it never runs past the farthest star, so for a galaxy, with no stars behind it, the scale ends at the photograph.

A galaxy is so far beyond every star that, paced by its distance, the first scroll would pass them all at once, and the slider would hold them in its first fraction of a percent.
So for an object far beyond where the photograph's stars end, the way passes the stars first, paced by their own distances, then crosses the empty space to the galaxy in a few turns of the wheel, and from there is paced as the way to a nebula is.
Where the stars end is measured on each photograph, so the same rule fits a galaxy and a far-off cluster of our own galaxy's stars, such as NGC 2419.
On the way to a galaxy, the scale shows a break where the stars end, and runs on in much larger even light-years to the galaxy.
When the entry says the object is another galaxy, the stars' part is labeled "Milky Way", so the reader knows they're passing our own galaxy's stars, not every star there is: the galaxy ahead is made of stars too.
The rest is labeled "Intergalactic space", shortened on a phone to "Intergalactic", so the two labels don't run together into one phrase.
Strictly, the Milky Way's sparse outskirts reach a few times farther than the break, but the labels tell the story the reader needs: our galaxy, then empty space, then the galaxy they're traveling to.
On the way to a far-off cluster of our own galaxy's stars, the break shows without labels, since the space past the stars is still our galaxy's.
The labels are hidden from screen readers, so the slider's value says instead whether the reader is among the Milky Way's stars or in intergalactic space.
The scale keeps the same layout for the whole way, so the thumb only ever moves away from Earth as the reader does.
Past a million light-years, the distance is written in millions with a tenth, as "12.0 million light-years", so the change from thousands to millions is easy to notice and the words keep their length while the reader travels.
Among the stars, the reader can't drag the view sideways: a pixel of the photograph spans hundreds of light-years sideways that far away, so the slightest drag would sweep the stars across the stage, while the galaxy wouldn't move at all.

## Traveling to one object alone

The 3D view places the whole photograph at the photographed object's distance, so in a photograph whose clouds lie at very different distances, such as the Flaming Star mosaic, the trip ends long before the farther ones.
So an entry can give an object it lists a trip of its own with `trip-in-3d`, such as the Tadpoles, far behind the Flaming Star.
The entry chooses, rather than every object far enough apart getting one, since a cluster inside a nebula would get a trip nearly the same as the nebula's, and only a few parts of a photograph are worth the trip.
Objects close together can share a trip, as the Spider and the Fly do, with `trip-in-3d-with` on the others.
It goes to the middle of their distances, since the reader would otherwise drift from one's trip to the other's.
The text gives both ends, as "6,500–7,300 light-years", so it agrees with the Distances view, and names the middle only to say where the photograph is.

A flat photograph can only be at one distance at a time, so a trip to one object sets the whole photograph at that object's distance.
Placing each object at its own distance instead would show the stars and the clouds moving apart in ways the photograph can't back up.
The rest of the photograph dims around the object with a wide, soft edge, since it isn't really at that distance, while the stars stay bright.

The reader chooses a trip by traveling toward it, with no list to pick from.
From Earth the photograph looks the same at any distance, so leaving Earth with the pointer on an object sets the photograph at that object's distance without a visible change.
A small object has room around it for a fingertip, but the pointer has to be on the bright part of a larger one, so zooming in on the middle of the photograph doesn't choose a neighbor.
Anywhere else, the photograph is at the photographed object's distance.
At Earth, "Traveling to" beside the distance names where the reader would go from where the mouse is, or from the object they've chosen since they last moved it, and a brief note names an object with a trip as they set off.
For about the first four turns of a mouse wheel, traveling toward another object still changes the choice, since a first scroll often comes before the reader has decided where to go.
The photograph keeps its size then, so the reader ends up where they'd be if they had aimed there from the start.
Empty sky doesn't change it.
Coming back to Earth lets go of the choice.
A trip chosen by a link holds until the reader has left Earth and come back.
Followed from partway to another object, the link goes on from there, with the photograph the same size, rather than sending the reader back to Earth first.

The keys and the slider have no pointer to aim with, so going forward they head for the chosen object, or else the object the trip goes to, and bring it to the middle of the view as soon as the photograph's edges allow.
On a trip to several objects, they head for the one the reader last scrolled or pinched toward, or else the first, since up close there may be nothing to see midway between them.
So a keyboard reader chooses a trip by choosing its object with N and pressing +, and the slider takes the same trip.
Once the reader has dragged the view, moved it with the arrows or scrolled or pinched toward something else, the keys and the slider go straight ahead instead, until they choose an object or come back to Earth.

Later on, a reader can still come to look at an object while the photograph is at another's distance.
Once they stop with it large, and near the middle or where they were scrolling toward, a line at the top says how far away it really is, with a button that shows it there.
It's one short line, since it covers the photograph just as the reader looks closely at it.
Meanwhile a mark on the scale shows where the object really is, after a break if that's past the scale's end.
The button leaves the reader where they are and moves the photograph back, so they still travel through the stars in between.
The object usually moves away from the middle then, since so far from the photograph its edges leave little room to move sideways.
If they're already past the object, the photograph keeps its size and they move back instead.
For ten seconds afterward, the same place offers the way back to the last distance, at the spot the reader left.
A chosen star's or object's panel stays open through all of this, and only its text changes.
Names and rings hide only while the photograph itself moves, or while a chosen star moves over it.

A trip's address names the object, as `#3d?to=IC%20410`, so it can be shared.
The About card explains the trips too, only on an image with more than one.
The Distances view, which shows how far apart they are, links to each trip under its print, and an object's panel, in either view, links to its trip as "Travel to the Tadpoles Nebula in 3D".

## Choosing a star

A star the reader chooses is found by working out where each star is on the screen in the script, since WebGL can't say what was drawn where.
A chosen star's ring goes around the part of its light that's bright enough to notice against the nebula, which is also the part a click or tap chooses it by, rather than its faint edge, which reaches much farther.
Its marks are drawn in an SVG over the canvas rather than in WebGL, so they stay the same size on the screen.
A dashed line runs through the star over the range of distances it probably lies in, and the same range is drawn faintly under the scale.
No name covers the line where it runs near the ring, though a name's short line may cross it, since the dashes are hidden right around the ring.
The star's tag moves aside, to the other side of its ring, or beside it, and any other name in the way moves too, or is left out when there's no room.
When the line runs straight up and down through the star, beside the ring is the only place clear of it.
As the reader moves past the star, the line can swing right around the ring, and the tag stays where it is until the line reaches it, then moves to the best place clear of it.
Seen from Earth the line shrinks to a point, so there the tag goes where the star's name does on the photograph.

The panel that describes it takes room from the stage rather than covering it: it slides open under the stage on a phone or on a screen held upright, such as a tablet, and beside it on other screens.
As the stage gets smaller, the view moves sideways to keep the chosen star on the stage.
Near a star by the photograph's edge, that can take the view past the edge, where the stage shows dark, as it does beside the photograph at Earth.
The view goes only as far past the edge as keeping the star on the stage needs.
When the reader starts traveling or dragging, the view glides back inside the edges and the star can leave the stage while its panel stays open.
Closing the panel or choosing a star that doesn't need the extra room also brings the view back inside.
At Earth the view never moves, so the photograph always looks as it was taken.

Beside the stage, the star's details are always shown below the summary.
Under the stage, the panel first shows the summary alone, with the top of the details fading out below it; dragging or tapping the bar at its top, or tapping the faded details, shows them too, and dragging the bar down closes the panel.
The panel under the stage takes up at most half the window, including its handle.
When the summary fills that space, the reader can scroll through it and straight into the details without changing the panel's height.
Keyboard and screen reader users reach the details by moving into them, which opens the panel to its full height.
It keeps its height when the reader chooses another star, and goes back to the summary alone when the reader drags, pinches or scrolls the view, so the sky comes back without closing the panel.

Stars can't be chosen by clicking the photograph, since thousands of them would compete with the objects for the pointer, but a link in the image's text can choose one there or show a few, and a star chosen in the 3D view stays chosen when the reader switches to the photograph.
Its ring is the size it is in the 3D view at Earth, and it's named as SIMBAD names it, or by its distance when SIMBAD has no name for it, as its tag is in the 3D view.
The photograph fetches the stars and their details only when a star is asked for, since most readers never choose one there.

## Choosing another object

The other objects the entry lists in the photograph, such as the galaxies around the Pinwheel, can be chosen the same way as stars, by pointing, clicking or tapping, or with N.
A chosen object's ring is an ellipse at the size and angle SIMBAD lists for it, so it grows with the photograph as the reader travels toward it, and is never too narrow to point at.
As on the photograph, pointing inside a ring finds it only while the ring is small on the screen; a larger one is chosen by its name or with N.
Its tag gives its name, and it has no dashed line, since it lies on the photograph rather than at a distance of its own in the 3D view.
Where a star's light and an object overlap, the pointer chooses the star, since the object is larger and easier to choose elsewhere.
N goes through the objects on the stage in the entry's order before the stars, since there are only a few of them.

The panel gives the object's kind and name, and how far away it is compared with the photographed object, such as "About four times as far away as the Pinwheel Galaxy: 87 million light-years. It only looks close to it from here."
When the catalog gives both sizes, the panel can compare how wide the two objects look with how wide they are from end to end.
For galaxies far behind, it compares how long their light took to reach us.
It mentions their shape when they look at least three times as long as they are wide, or their apparent size when the photographed object looks at least 75 times as wide.
Its details leave out the section on how well a star's distance is known and what Gaia measured, and give what SIMBAD lists: the object's size on the sky, its real size and its distance, as the middle of how many measurements, with a link to the object there.
When the entry gives the object its own distance, the panel uses that one, and the details leave out SIMBAD's, so the two never disagree on screen.

## What the panel says

The panel compares each star with the photographed object and the other stars in the photograph.
The tests beside the code (`star-description/*.test.ts`) state each rule below as named examples, with the cases this section leaves out.

When the chosen star or object has an article on English Wikipedia, a link follows the summary, before the measurements.
It reads "Wikipedia ↗" when the panel already gives the article's title, and names the article otherwise, such as "69 Orionis on Wikipedia ↗" for f¹ Ori.
The name comes first so it stays in place as the reader steps through stars with and without a classification.
The kind of star SIMBAD lists appears in italics just below the name.
When the star has companions, the summary gives them by name when they have names people would say, and the details credit the Washington Double Star Catalog.
The catalog also lists stars that only line up as seen from Earth, so a companion counts only when the catalog says the two belong together, or, when it doesn't say, when Gaia measured both well and puts them at the same distance and close to each other.
Many stars of a cluster are at the same distance without being pairs, so two stars that move past each other faster than gravity could hold them are left out, even when the catalog says they belong together.
A pair the catalog vouches for can move up to three times as fast when Gaia's measurements fit one of the stars poorly, since a close companion of its own may be what moves it.
A pair whose distances in the panel would plainly disagree, by more than a tenth, is left out too.
Each companion that Gaia sees as a star of its own is a link that chooses it and leaves the reader where they are, in either view, and Back returns to the star they came from.
Its own panel links back, and when a star has no name people would say, the link is on words such as "a companion star" instead, so there's always a way back.
A companion that isn't among the image's stars has nowhere to go, so it's plain text: Gaia may have seen it as one star with the brighter one, or have no distance for it.
The summary also says when a star has a known planet, or may have one, and the details credit the NASA Exoplanet Archive or Gaia DR4.
For a possible planet, it says what was seen, dips in the star's light or a wobble in its position, so the reader knows why it's only possible.
The credit for a known planet links to the planet's own page in the archive.
NASA's illustrated catalog isn't linked, since its addresses have changed before and its pictures are imagined.
The summary says when a star is a red dwarf, going by its color and how much light it gives off, and leaves out stars that dust may only make look like one.
Some ways of measuring a planet's mass give only the least it can be, and then the sentence says "at least".
It leaves out a mass that's only the most it can be, or a guess from the planet's size.
The summary has up to four paragraphs, always in the same order, so a reader stepping through stars knows where to look:

- Where it is: its distance, and anything that stands out about its position or brightness in this photograph.
- What it is: its temperature, width and light, and what its kind means, skipping explanations that repeat the observation.
- What's around it: its companion stars and planets.
- What it does: how its brightness changes, and how fast it moves.

They use the same type and color, and only appear when there's something to say.
Facts that explain each other share a sentence: a red dwarf's kind and how cool it is, how a star no hotter than the Sun gives off more light by being so wide, and a planet and the dips in light it causes.
How far the star is in front of the photographed object or behind it is rounded no finer than the object's distance is known; a star closer to the object than that may be in or near it, and the summary says so.
In front of a galaxy, it says the star is in our own galaxy, the Milky Way, not in the photographed one, instead of how many light-years in front of it the star is: the galaxy's distance is known only to within a million light-years or so, so that number would claim far more than anyone knows.
When the parallax is less than three times its uncertainty, the summary says "Roughly" before the distance instead of "About", and leaves out how far the star is from the photographed object, which would be even less certain.
When Gaia's parallax of a star is smaller than its own uncertainty, its distance is an estimate from how stars are usually spread in that direction, so the summary starts by saying Gaia couldn't pin it down and gives the estimate's range instead of one distance.
Its tag gives the same range when the star has no name.
The summary then says the star is in front of the photographed object or behind it only when the whole range is, going by the range as it's written, so the sentence never disagrees with its own numbers.
When the range includes the object, the summary gives only the range, since saying the star may be near the object would suggest more than anyone knows.
The range is rounded outward for the same reason, so a star is never said to be behind an object that its estimate includes.
The details don't repeat the range; they say what the estimate is based on, and only then that Gaia's measurements fit a single star poorly, if they do.
When Gaia's estimates agree across releases, the summary compares the star's width and light output with the Sun's.
It says so in one sentence when a star is much like the Sun in temperature, width and light.
The Gaia DR4 number links to that release's record of the star, since its number can change between releases.
The details can still leave out the star's mass, since stars of different masses can give off the same amount of light.
For stars that move unusually fast across the sky, the details give the rate when Gaia measured it well.
A star SIMBAD already lists as fast counts from half the rate others need, so its panel can say how fast instead of only that it is.
The summary turns that rate into how long the star takes to move by the width of the full Moon, since few readers can picture an arcsecond, and gives a speed when Gaia measured the distance well.
It says "at least" because the star may also be moving toward us or away.
The summary says everything it knows about a star that's worth a sentence, rather than choosing the most interesting, so an unusual star has more to read than an ordinary one.
SIMBAD lists some ordinary stars as white dwarfs, so when a star gives off far too much light to be one, even at the nearest it's likely to be, the panel doesn't call it one.
For a variable star with enough readings to show a clear change, the details give the range in brightness after leaving out the brightest and faintest 5% of readings.
This describes what Gaia saw during its visits, so the range can miss a brief eclipse.
When SIMBAD is sure what kind of star it is, the summary says plainly what such a star does, as in "We see the pair dim".
When only Gaia's readings suggest a kind, it says what the changes look like, as in "as if two stars were passing in front of each other".
When Gaia's readings suggest a different kind from SIMBAD's, it says both.
A star can vary in more than one way, and Gaia gives only the kind that fits best, so the two can both be right.
When the spectral type gives a single clear luminosity class, the details explain it beside the original code, as in "K0III (giant)".
Gaia gives the kind of change in brightness, so the summary gives times typical of that kind without claiming a measured period for the star.
An O star's temperature comes from its spectrum even when its brightness varies.
With at least 100 stars whose distances Gaia measured well and whose positions fit a single star well, the panel can point out the nearest star or one among the nearest one percent.
It can also point out a star among the ten brightest by Gaia's measurements that's farther away than most of those with good distances.
The comparisons allow for the ranges of likely distances, so overlapping ranges never decide which star is nearer.
The site makes these comparisons before splitting the details into groups, so the reader only needs to fetch one group.
When Gaia omits either bound of a temperature estimate, the details still give the estimate but the summary leaves out the comparison with the Sun.
The summary never compares a nova with the Sun, since its light comes from two stars and the gas between them.
For a temperature close to the Sun's or much cooler, the panel compares the star's surface with the Sun's only when Gaia gives a narrow estimate and there's no hot-star fit or O, B or A classification.

A star with a name in the IAU's catalog of star names, the list the sky charts name stars from, is called by that name, so Menkib is called Menkib in the 3D view as on the charts, even though SIMBAD's main name for it is ξ Per.
SIMBAD's other proper names aren't used this way, since some are other spellings and some aren't names of stars.
A planet's name adds a letter to its star's, so a star with a known planet is called by the name the planet uses, such as KELT-7 for the star of KELT-7 b.
Otherwise the summary calls a star by its name in SIMBAD; when that's a name no one would say aloud, such as one built from its position or a survey number, it uses the best of the star's other names that people use when they write about it, and a star with none is "this star".
The details still give the main name under "Known as", so the star can be looked up by it.
The script that fetches the stars chooses the name and saves it with the star's details, so the panel doesn't have to fetch all of a star's names.
SIMBAD writes the Greek letter of a Bayer name in Latin letters, as in ksi Per, and the heading writes it in Greek, as ξ Per; the details keep SIMBAD's spelling, since SIMBAD's search doesn't take the Greek letter.
A star numbered in a cluster's catalog, such as NGC 2244 173, is called by that name rather than "star 173 in NGC 2244", because Gaia puts many of the stars in those catalogs well in front of the cluster or behind it.
Galaxies identified by SIMBAD stay out of the stars the reader travels through, so a labeled galaxy like NGC 5473 stays on the photograph as the reader travels.
A possible galaxy stays among the stars, and the panel explains the uncertainty.
If Gaia measures a parallax large enough to put the object inside the Milky Way, the viewer treats it as a star even if SIMBAD lists it as a galaxy.
When the summary says an object isn't a star, or may not be one, because SIMBAD lists it as a galaxy or Gaia classifies it as a galaxy's bright center, it says nothing more about it.
The panel, the dashed line and the scale all leave out the range of distances estimated for a star, since that range would be misleading for a galaxy.
Both views wait for the details before giving a distance in the tag, and use "This object" for a possible galaxy with no name.

Gaia puts O stars far too cool, so when the summary gives the temperature from the spectral type, the details leave out Gaia's.
For other stars, the summary calls a star hot only if Gaia's temperature is hot across all of its likely range.
Gaia's two fits of a star's temperature sometimes disagree, often because dust in front of a hot star makes it look like a cooler one.
Then the details give both, saying they're two estimates that disagree, and if the hotter one is hot, the summary says the star may be hot, though the estimates disagree.

The details are grouped by where they come from: how well the distance is known, credited to Bailer-Jones et al.; what Gaia measured, with a link to the star in VizieR, credited to ESA/Gaia/DPAC; and, for a star SIMBAD lists, what SIMBAD lists, with a link to the star there, credited to SIMBAD.
Each credit links to its license, since Gaia's and SIMBAD's licenses ask for that wherever their data are shown.

## The trip in from the ground

For an image whose "In the sky" section has a first panel, the 3D view can start a little before Earth, on the ground, looking at the sky that panel shows: the same facing, latitude and way up, with the same hills, patterns, names and compass points, but on the night sky rather than paper.
A scrap of night paper beside that panel's caption, "Travel there in 3D", opens the viewer there.
What the page shows readers who can't have the trip is in [`spec.md`](spec.md), with the finder chart.
From the ground the reader travels in as they travel anywhere else, by scrolling, pinching or the keys, and the trip closes in on the photograph's frame and ends exactly at the view from Earth, where the travel through the stars continues.
The whole trip happens at Earth: the view only narrows, from the open sky down to what the telescope saw.
So the slider gives the trip its own stretch at the start, drawn as a wedge narrowing to a telescope, rather than a stretch of distance, and the distances start at the telescope.
The slider moves evenly through the trip, and Home goes back to the ground.
Traveling in pauses at Earth, so the photograph exactly as it was taken registers before the stars start passing; only a link to a view past Earth goes straight there.
Scrolling back out stops there too, and a little longer when it's all one scroll, since the reader often only wants the whole photograph back, and the turn to the horizon would take them by surprise.
It never waits more than about a second, so a reader who keeps scrolling always gets to the ground.
The photograph shows inside its frame the whole way, however small, so the reader always sees what they're closing in on rather than an empty outline.
So the reader sees where the photograph is in their own sky before seeing it up close, and the first panel and the 3D view become one movement rather than two separate pictures.

The trip only zooms and turns, so the view from Earth is still exactly the photograph.
The first panel's view is drawn so that, near the photograph, it is the photograph's pixels zoomed and turned, which is why zooming into it can arrive exactly at Earth without a jump.
A photograph that is mirrored on the sky can't be reached by zooming and turning, so it gets no trip.
Neither does a photograph that never climbs far above the horizon at the site's latitude, since the first panel would be mostly hills.

The panel's lines, stars and names stay as the trip closes in, and leave by moving off the stage, so the sky around the photograph never thins out on its own.
They fade only at the very end, once the photograph nearly fills the stage, since the view from Earth shows nothing beside the photograph.
Lines and names stop at the photograph's frame, so they never cover it.
The photograph's name stays beside its frame as the frame grows, and moves around it as the sky turns, so it keeps its place among the stars, as the stars' names do.
A star's name keeps the same distance from its star as on the panel, so it stays beside the star however large the sky is drawn.
When the panel has no room to name the star "Finding it" starts from, the trip names it beside the star itself, once it has drawn the sky large enough to make room.
As it closes in, the view leans toward the star "Finding it" starts from, so that star and the photograph stay on the stage together for as long as they fit.
The lean grows and fades with the zoom alone, so the view drifts along one smooth curve rather than aiming at one framing and then another.
It turns the sky only once the hills and that star have left the stage, so the ground never tips and directions such as "below Betelgeuse" still match what the reader sees.
It finishes turning before the photograph fills much of the stage, so the reader arrives at it the right way up.
When that star is so close to the photograph that it would stay on the stage almost to the end, the trip turns anyway, since by then the reader has found the photograph.
Midway, the trip passes through the close-up's area, so it shows what the close-up shows by the time the stage takes that area in.
Fainter stars come in steadily from the start, and the close-up's star names fade in as the trip reaches its area, so there's no empty stretch between the two panels.
Names of stars on the photograph are left out, since the photograph would cover them as soon as it grows, and a name with no room on the first panel fades out as the photograph's frame reaches it rather than showing cut off.
Stars over the photograph fade as it grows, since the photograph shows its own.
On a phone or a screen held upright, the first panel starts filling most of the stage's height, cut off at its sides around the photograph, rather than as a strip across the bottom of the stage with tiny names, since a chart that small can't be read anyway.
While on the ground, the distance scale says where, which way and when the reader is looking, such as "From Oklahoma, facing south on February evenings", rather than a distance.
On phones it leaves out "From Oklahoma", so the label fits on one line; the first panel's caption already names the place.
Pointing at a name, or at the star or lines it names, highlights them together, as on the finder chart on paper, for as long as the sky is drawn; a tap or click keeps them highlighted until the reader taps or clicks somewhere else.
As on paper, the Pleiades' name highlights all six of the stars most people can see in the cluster.
The trip draws its lines, stars and names, and their highlights, from the same widths and colors as the paper chart, so a change to one changes both.
The 3D view's own stars can't be pointed at or chosen on the trip; choosing one with the keys takes the reader to Earth first.
Traveling back onto the trip deselects a chosen star or object and closes its panel, since the photograph is too small there to show where it is, and the trip's address doesn't keep it.
Dragging doesn't move the trip, and its hint says what the reader can do there instead: travel, and choose a name.
On the way to another galaxy, the scale's "Milky Way" and "Intergalactic space" labels wait until Earth, since the trip comes before any of the distance they label.

The trip is all motion, so a reader who prefers reduced motion doesn't get one: the scrap isn't shown, and the 3D view starts at Earth, as it does without a trip.

## The side view

The side view pulls the photograph apart along the line from Earth, seen from a little to the side.
Each object the entry lists is cut out of the photograph at its distance, the galaxies and quasars behind are rings at theirs, and the stars are drawn at theirs.
It's drawn in color, since an ink negative of faint gas barely shows and a crowded field of ink stars turns into a solid patch.
The clouds and the stars add their light, as they do in the photograph, so a field crowded with stars, such as one in the Milky Way, builds up into a glow.
Each star is tinted by its Gaia color and drawn as bright as it looks in the photograph shown at the drawing's width, the way the 3D view draws it from Earth.

When the objects are within twenty times each other's distance, the axis counts light-years from Earth and the layers grow with distance, as the view from Earth does.
A photograph's view is often too narrow to draw at its true angle, so the side view widens it until the farthest layer is about half as wide as it is deep.
Otherwise, each step of the axis is ten times farther than the one before, with a dashed jump from Earth to the first step, and the layers still grow from Earth, though not to scale.

It opens seen from 35° to the side, where the layers stand apart while each one still faces the reader, unless the entry gives another turn.
On a stage taller than it is wide, as on a phone, the drawing stands upright instead, since an axis across the width would leave the layers too small to see.
It's seen from higher up, so the axis climbs from Earth at the bottom, with its numbers to the left and "light-years" above the last one.
It opens with the axis leaning, whatever turn the entry gives, since straight up it would line up with the farthest layer's edge and look longer than it is.
The reader can turn it by dragging it or with the left and right arrow keys, since no single turn shows every photograph's layers well.
Across a wide screen it turns from straight on to nearly edge-on; upright it turns less, since the axis would run off the sides.
Dragging across a wide screen moves the near end of the axis the way the pointer goes, and one drag across most of the drawing turns it all the way.
The upright drawing turns like a steering wheel around its middle, so whichever part the reader holds follows the finger.
After a quick drag it keeps turning and slows to a stop, as the 3D view does; touching it again stops it, and it doesn't happen for a reader who prefers reduced motion.
Scrolling doesn't turn it, since scrolling zooms the photograph and travels in the 3D view.
It only turns sideways: it stays tilted the same amount downward, so the layers never line up behind each other and hide each other, and it keeps its size as it turns, so it doesn't seem to come closer or move away.
It rises and falls a little as it turns instead, staying centered on its own height, since sizing it to fit everywhere it would reach at any turn leaves it smaller at every one.
Straight on, it shows the layers nested at their own sizes rather than the photograph, since it's drawn without perspective.
The rings of the galaxies behind have the shape of their outlines on their layer, so they flatten as the layer turns, like the objects cut out of the photograph.
A dashed line runs from each object down to the bottom of its layer and along it to the axis, where a dot marks its distance, so the reader can see where it is in depth as well as on the photograph.
Dashed lines keep the same dashes as it turns, so the dashes stretch and shrink rather than marching along the lines.
The drawing's lines are all at least a pixel of the screen thick, however small it is, since thinner ones fade into the sky.
Each name has one place beside its object, chosen as the one with room at the most turns, off the frame where it can be, so the names stay put as the drawing turns.
A name moves only when its place runs out of room, and comes back once there's room to spare; a name with room at only a few turns, wherever it goes, is left out, rather than flashing on for a moment.
Names fade in and out as they appear, move or are left out, rather than pop.
Names never cover the axis's numbers or another object small enough to hide, so no name points at nothing.
In the upright drawing they stay to the right of the axis where they can, since a name among its numbers reads as one of its marks.
They also keep off the photographed object's dashed frame, except for that object's own name, and they're outlined in the sky's color, so the lines behind them stop short of the letters.
On an axis in powers of ten, every mark is numbered when the numbers have room, as on a wide screen, so the reader doesn't have to work out the ones in between; otherwise every other mark is, and a number that would still touch the one before it is left out.
On a touch screen, pinching enlarges the drawing up to four times around what's between the fingers, and it springs back when one lifts.
It doesn't stay enlarged, since one finger already turns the drawing and couldn't also move around in it.
Its hint says the reader can drag it, and its Controls card lists that and the arrow keys.
The page draws it once it's opened, fitted to the stage, and again for each turn; the build gives only what it shows, since a drawing made in advance would be replaced before the reader saw it.
A line under the hint says it's loading until the drawing and every cut-out are there, and says so if they didn't load.
Opening the view again tries again to load whatever failed.
The stars are drawn with WebGL2, and the drawing doesn't wait for them, so it fits and turns while they load; without WebGL2 it turns without stars, and the "Stars" switch is left out; if the stars fail to download, the switch is taken away at that point.
It fills the stage under the bar, as the photograph does.
Its axis runs the stage's width, and when the stage is taller than that leaves room for, the drawing grows taller to fill it and draws its layers larger, up to a farthest layer as wide as the axis is long.
Its caption says that each object is shown at its distance and how to read the axis, so it follows from the kind of axis rather than being written for each entry.
It's under the drawing, as wide as a long line of text, so it takes few lines from the drawing.
On a phone held either way, or any screen that's short or held upright, where it would take too much of the height, an "About" button in the bar opens it in a card.
Since nearer objects are drawn smaller, a nearby cloud can be too small to make out in the drawing.
So when it cuts out more than one object, a panel shows a small print of each, nearest first, with its name, its distance and a link to its trip if it has one.
On a screen held sideways, the prints run in one column beside the stage, so the drawing keeps as much of the width as it can.
Otherwise they run in one low row under it that scrolls sideways, and the drawing shrinks to fit the room that leaves.
A mouse wheel scrolls the row too, since most mice can't scroll sideways.
Tapping a print in that row opens a card with a larger one, sized to fit it.
The card opens just above the row, so it's near the print that was tapped, covers less of the drawing, and keeps the object's name at the same height from one card to the next.
It closes if the screen is turned or widened so that the prints move into the column, which has no cards.
The card enlarges the photograph's pixels at most three times, since a small object turns blocky past that.
Each print is wide enough for a distance such as "11,000 light-years" to fit on one line.
The prints come from the photograph with its stars, since removing the stars can take most of a small galaxy with them, as it does NGC 5477.
The drawing's cut-outs still come from the starless one, since the drawing places the stars itself, at their own distances.
That leaves NGC 5477 barely visible under its name there, but it would be only a few pixels wide even with its light back, and its print shows what it looks like.
A tiny object is shown small, with more of the sky around it, rather than enlarged into a blur.
An object gets no print when most of it is inside a larger object's outline, since its print would show almost the same part of the photograph; the photographed object always gets one.
The entry can leave an object out of the side view altogether when it's part of another, such as NGC 1893, the cluster inside IC 410, which the labels still name on the photograph.
Its layer would only repeat the other's, a little in front of it or behind it.
On a narrow screen it fits the screen's width and draws its names and numbers larger, so they stay readable, and on a wide screen it draws them smaller than its own scale would, so they don't crowd it.
The room it keeps around the drawing for its names and numbers follows their size, so a wide screen, with smaller names for its scale, leaves less of the stage empty.
The labels don't change it, since it names every object already, but they stay on for when the reader goes back to the photograph.
In their place in the bar, a "Stars" switch hides the stars, which can veil the clouds and the galaxies behind, so the objects and their names stand out.
It starts on, unless the entry starts it off for clouds that the stars would veil, as in the Flaming Star, where the stars blur IC 417 and NGC 1931 into the haze.
It goes back to how the entry starts it whenever the viewer opens again, and it isn't kept in the address, since the drawing is about where the objects are, and the stars are only part of the scene.
The page loads the stars only once they're first shown, so a reader who leaves them off doesn't download them.

## The address

While the viewer is open the address ends in `#photograph`, so the back button closes it and a link with that ending opens it.
The 3D view's address ends in `#3d` instead, and the side view's in `#side`.
The side view's address keeps what the photograph showed and chose, such as `#side?object=NGC%205474`, so going back to the photograph, even after a reload, brings them back.
Once the reader leaves Earth, the address also says where they are, such as `#3d?ly=3270&ra=98.0123&dec=4.9061` (light-years from Earth, then the right ascension and declination of the middle of the view).
A star the reader has chosen adds its own right ascension and declination, such as `&star=98.11234,4.71556`.
A chosen object adds the name the entry lists it under instead, such as `&object=NGC%205474`.
So a copied address or a link in an entry's text opens the 3D view at that place, with that star or object chosen.
A star or an object chosen on the photograph is given the same way, such as `#photograph?object=NGC%205474`.
What a link shows together adds `show` once for each of them: an object by its name, a star by its right ascension and declination, or `behind` for the galaxies behind, such as `#photograph?show=NGC%205474&show=NGC%205477`.
The list of what's worth finding is `#photograph?worth-finding`, with the star or object chosen from it after that, as in `#photograph?worth-finding&object=NGC%205474`, and the 3D view's is `#3d?worth-finding` in the same way.
Opening or reloading an address with one chosen shows it as closely as choosing it does, and in the 3D view the address says where a flight is going as soon as it sets off.
What a link shows stays in the address while the labels are on, so turning the labels off brings it back after a reload too.
With the objects labeled, either view's address ends in `labels`, such as `#photograph?labels` or `#3d?ly=3270&ra=98.0123&dec=4.9061&labels`.
On the trip in from the ground, the address ends in `#3d?sky` on the ground, and says how far through the trip the reader is once they've started, such as `#3d?sky=0.4`, from 0 on the ground to 1 at Earth.
