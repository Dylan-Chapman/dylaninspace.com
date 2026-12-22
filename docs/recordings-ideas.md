# Recordings: ideas and order of work

**Temporary.**
This is a working document for the Recordings section, saved so the ideas aren't lost between sessions.
Delete it once its decisions have moved into [`spec.md`](spec.md).

The opinions here are recommendations that Dylan liked in outline but didn't approve one by one, so treat them as a direction rather than decisions.
What Dylan has said is under "Agreed".

## Agreed

- Recordings is the site's third section, beside Writing and Photography.
  There's no umbrella section such as "Observations" over them: an entry goes in the section of its main part, and separate entries link to each other with `related`.
- Recordings will be a couple of minutes long at most.
- The first pass is rough: a page to react to.
- The page shouldn't look like scientific instrumentation by default.
  The depth is there for anyone curious.
- The drawing of the recording and its controls are in the sky, and the reading is on paper.
  A drawing that moves feels natural in the sky and odd on paper.
- The recording is drawn as a 3D landscape by default, over a small, flat drawing of the whole recording.
  It replaced a flat close view, which mostly repeated the small drawing at a larger size.
- The drawing stays in plain starlight.
  Color was tried on a real recording, and it took away from the drawing's elegance.
- Playing and movement belong in a viewer, as photographs have, with a still preview on the page.
  It isn't built yet; the plan is under "What to build next".
- The page has its own play button in the site's style, rather than the browser's audio player, which stays only for readers without JavaScript.

## The recorder

Dylan's recorder is an Olympus LS-10, most likely set up like this:

- PCM WAV at 48 kHz and 24 bits.
- The recording level set by hand, with the meter mostly around -12 dBFS, so there's room for a sudden loud sound with the limiter off.
- Zoom Mic off, and the low-cut filter off when conditions permit.
- Wind protection whenever it's outdoors.

What follows from that:

- Two minutes in stereo is about 35 MB, too large to publish or commit, so the page needs a compressed copy.
- The LS-10 records in stereo through its own two microphones, and the spectrogram mixes them into one channel.
- With the low-cut filter off, wind and rumble stay in the recording, so expect bright haze along the bottom of the spectrogram.
- Recorded with that much room, it will sound quiet beside other things on the web.
  The spectrogram isn't affected, since loudness in it is measured against the recording's own loudest sounds.

## Order of work

1. **The page.**
   A flat spectrogram on the sky with a play button, a short personal text on paper, and a few moments Dylan has marked by hand.
   A first version of this is built.
   - A `<RecordingLink>` in the text can play from a time, choose frequencies or turn the landscape, the way `<PhotographLink>` opens something in a photograph.
2. **Zooming through timescales**, with slowed playback: the whole recording, then one chirp, then the pulses inside it, and perhaps the waveform.
   - Two minutes across 1,000 pixels is about 0.12 seconds per pixel, so working out the spectrogram in the browser while zooming seems feasible.
     It's untested, so try it on a phone early.
   - Pulses need a shorter analysis window than the full view: a short window tells apart sounds close together in time, and a long one tells apart sounds close together in frequency.
   - The math is in `scripts/spectrogram/`, since only a script uses it now.
     It needs no Node modules, so it can move to `src/utils/` when the browser needs it.
3. **A spectrogram landscape in 3D**, of time, frequency and loudness.
   A first version of this is built, and is what a recording's page shows.
   - Dylan likes it seen straight on from the front: low to high frequency runs across nearly the full width, and new sounds come in at the near edge and drift away.
     It's drawn in lines only; a version in points added nothing.
   - Side stays as a shortcut, though its angle may still change.
     Above goes when the viewer is built, for the reasons given in its plan.
   - It opens on the whole recording, and closes in on the last nine seconds when it plays.
   - The lowest frequencies slope down to the ground, since wind stood as a bright wall along the edge.
     Very low sounds therefore look quieter than they are.
   - Still to find out: how it looks with real hiss, wind and insects, and whether it's fast enough on a phone.
   - The flat close view let the reader choose a sound to hear it from there.
     Choosing a ridge in the landscape could do the same.

### What to build next

The viewer comes before the first published recording.
Publishing also needs a calmer, real recording, a try on an iPhone, and a decision on how recordings are published, under "Open questions".

In this order:

1. **A viewer, as photographs have.**
   The page shows a still preview, and all playing and movement happens in the viewer.
   - On the page: a shorter, still landscape with the moments' names and a play button on it, and no handles, view buttons or timeline.
     The title should then fit on the first screen of a laptop or a phone, which it doesn't now.
   - Choosing the preview opens the viewer and starts playing at once, so hearing a recording takes no more taps than before.
   - In the viewer: the landscape with everything the page's player has now, and the play button and timeline along the bottom, where the 3D view of a photograph has its distance line.
     There's no page to scroll there, so on a phone one finger can turn and tilt the landscape.
   - Links in the text and the list of moments open the viewer at that spot.
     Back and Escape close it, as they do a photograph, and return the reader to their place in the text.
   - Closing it stops the sound, so nothing plays without a visible way to stop it.
   - Without JavaScript the page keeps the still spectrogram and the browser's own player.
   - Take care with keyboard focus, and with fitting the controls on a phone held sideways.
   - Drop the view from above.
     A minute of sound takes up little of a wide screen there, while the small drawing shows the same thing much wider, and on a phone the names cover the drawing.
     Its use on a phone was tilting the landscape, which a finger can do in the viewer.
   - Try making the preview an image, drawn by a script, so the page needs no WebGL and the landscape's code loads only when the viewer opens.
     The camera and the loudness around each line are worked out without a browser already, but the hiding of ridges behind others is done by WebGL, so the script needs its own way.
   - Share the Back button handling with the photographs' viewer rather than writing it again.
     `recordings/` can't import from `images/`, so `viewer-history.ts` moves to `common/` first.
   - Reading while listening gives a reader only half of each, so the page doesn't support it.
     If it's wanted later, the text could also be in a panel in the viewer, beside the landscape on a wide screen and pulled up from the bottom on a phone, as the panel about a star or an object is.
2. **Slowed playback of a short stretch**, looped, so a reader can hear a cricket's pulses or the notes inside a trill.
   It's part of zooming through timescales above, and it helps with both ideas below.
3. **Finding repeated sounds.**
   Choosing a sound keeps its other occurrences bright and dims the rest, as the frequency handles do.
   - Start from the moments Dylan has marked: a script looks for close matches to each, for Dylan to confirm by ear before publishing.
     That leaves out false matches and needs little work in the browser.
   - Call them similar sounds, not the same bird, since the recording can't show that.
   - Wind and overlapping birds make matching harder, so try it on a real recording early.
4. **Rhythm**: how fast a sound pulses, such as a cricket's 4 kHz tone pulsing five times a second.
   The landscape shows the tone and its interruptions, but not the rate.
   - It could be another view of the landscape, with frequency still from left to right and pulses per second in place of time.
     The cricket would be a peak at 4 kHz and 5 pulses a second, probably with fainter ones at 10 and 15.
   - More simply, choosing a sound could say "pulses about 5 times a second".
   - Measure it from the audio with a short window, since the drawing blurs pulses faster than about 20 a second.

Also liked, with no place in the order yet:

- A time-delay (phase space) drawing of the sound as the recording's glyph, since the site already has a phase-attractor form.
  It suits short, isolated sounds, with the delay tuned to their fundamental frequency.

### Color, tried and left out

- The first trial drew clear sounds, such as whistles, in gold and noisy ones, such as wind, in cool gray, on the made-up recording.
- The second colored a real, windy recording by how well the recorder's two microphones matched, first in sage, then ochre, then clay, with the rest in starlight.
  The measurement worked: loud wind barely matched, and most loud bird calls did.
  But distant birds matched badly too, so it didn't separate birds from wind, and it isn't something a visitor would wonder about.
- Splitting the sound the same way removed nearly all the wind, but cut the ends off chirps, which sounded robotic.
  The frequency handles let the reader leave out most of the wind more simply.

## References Dylan shared

What to borrow from each is a suggestion, not a decision.

- **[Dawn Chorus, "Bird songs to read along"](https://dawn-chorus.org/spectograms/)**: one short song at a time, printed in grainy dark ink with the fainter sounds in a warm second color.
- **[Dawn Chorus Score](https://dawn-chorus.org/dawn-chorus-score/)**: a video in which the sun rises along a curve while each species has a row showing when it sings.
  - Borrow the rows: under the spectrogram, a line for each voice Dylan can name, showing when it's heard.
    Moments would then need an end as well as a start.
  - The sun hardly moves in two minutes, but a small mark could show where the recording falls in the morning or evening.
    That needs the time of day, and entries only have a date.
- **[The Cry Wolf Project, 3D spectrograms](https://www.thecrywolfproject.com/3d-spectrograms/)**: a howl as a landscape that can be turned, with time, frequency and height for loudness.
  - Borrow the ridges for the 3D step.
    Leave its rainbow colors and its long row of settings.
  - It draws only while playing, and its page says to use a larger screen than a phone.
    Ours should show the whole recording before it plays, and work on a phone.
- **[Chrome Music Lab, Spectrogram](https://musiclab.chromeexperiments.com/Spectrogram/)**: draws sound as it happens, from samples or the reader's microphone.
  - Borrow how directly the picture follows the sound, perhaps as ink that darkens as it's played.
    Leave the microphone, since the page is about Dylan's recordings.

## Left for last, or left out

- **Stereo position as a color**, left out along with the other colors.
  Two channels mostly give only left and right, and the difference in phase is ambiguous at high frequencies when the microphones are spaced apart.
- **Selecting and removing regions of any shape**, left out.
  It leaves artifacts that can be heard, and it feels like an editor rather than a page.

## Rules that apply

- Name a place only as broadly as the photographs do, such as "Oklahoma", never a town or anything finer.
- Listen to a recording for voices before publishing it.
- Drawings on paper are line work or ink in the text color, and record something real.
- Each page has at most one atmospheric moment.
- The sky is neutral gray only in Photography, because of color.
  Recordings uses the usual night blue.

## Open questions

- Should the spectrogram be drawn from the original WAV rather than from the compressed copy?
  Compression removes some of the highest and quietest sounds, and at a low bitrate it also blurs loud notes: the whistles in the sample have faint halos.
  If so, the script could also make the compressed copy, so both come from the same file.
- Should the published copy be made louder, and by how much?
  Raising the whole recording by one amount, once, before compressing it, does no harm as long as the loudest peak stays under full volume.
  It raises the hiss and wind by the same amount, and wind gusts can leave little room.
  The windy test clip already peaks at -1.5 dBFS, but it's a worst case, not an example of how Dylan sets levels, so decide this with a more typical recording.
- Does a recording belong on the home page, beside recent writing and the newest photograph?
- What should happen between marked moments and links in the text: are both needed?
