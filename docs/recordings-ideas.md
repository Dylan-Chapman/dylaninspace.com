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
- The drawing stays in plain starlight for now.
  Color waits for a sweep of the whole site's colors, rather than being settled here first.
- The page has its own play button in the site's style, rather than the browser's audio player, which stays only for readers without JavaScript.

## The recorder

Dylan's recorder is an Olympus LS-10, most likely set up like this:

- PCM WAV at 48 kHz and 24 bits.
- The recording level set by hand, with peaks around -12 dBFS, so there's room for a sudden loud sound with the limiter off.
- Zoom Mic off, and the low-cut filter off when conditions permit.
- Wind protection whenever it's outdoors.

What follows from that:

- Two minutes in stereo is about 35 MB, too large to publish or commit, so the page needs a compressed copy.
- The LS-10 records in stereo through its own two microphones, and the spectrogram mixes them into one channel.
- With the low-cut filter off, wind and rumble stay in the recording, so expect bright haze along the bottom of the spectrogram.
- Peaks at -12 dBFS will sound quiet beside other things on the web.
  The spectrogram isn't affected, since its ink is measured against the recording's own loudest sounds.

## Order of work

1. **The page.**
   A flat spectrogram on the sky with a play button, a short personal text on paper, and a few moments Dylan has marked by hand.
   A first version of this is built.
   - Later, a link in the text could play a moment, the way `<PhotographLink>` opens something in a photograph.
2. **Zooming through timescales**, with slowed playback: the whole recording, then one chirp, then the pulses inside it, and perhaps the waveform.
   - Two minutes across 1,000 pixels is about 0.12 seconds per pixel, so working out the spectrogram in the browser while zooming seems feasible.
     It's untested, so try it on a phone early.
   - Pulses need a shorter analysis window than the full view: a short window tells apart sounds close together in time, and a long one tells apart sounds close together in pitch.
   - The math is in `scripts/spectrogram/`, since only a script uses it now.
     It needs no Node modules, so it can move to `src/utils/` when the browser needs it.
3. **A spectrogram landscape in 3D**, of time, pitch and loudness.
   A first version of this is built, and is what a recording's page shows.
   - Dylan likes it seen straight on from the front: low to high pitch runs across nearly the full width, and new sounds come in at the near edge and drift away.
     It's drawn in lines only; a version in points added nothing.
   - Side and Above stay as shortcuts, since each shows something different.
     Their angles may still change.
   - It opens on the whole recording, and closes in on the last nine seconds when it plays.
   - The lowest pitches slope down to the ground, since wind stood as a bright wall along the edge.
     Very low sounds therefore look quieter than they are.
   - Still to find out: how it looks with real hiss, wind and insects, and whether it's fast enough on a phone.
   - The flat close view let the reader choose a sound to hear it from there.
     Choosing a ridge in the landscape could do the same.

Also liked, with no place in the order yet:

- Playing only a chosen stretch of time, looped and slowed.
  The other half of this idea, playing only a chosen band of pitch, is built as the two handles on the landscape's front edge.
- A time-delay (phase space) drawing of the sound as the recording's glyph, since the site already has a phase-attractor form.
  It suits short, isolated sounds, with the delay tuned to their pitch.

### Color, for the site's color sweep

A trial drew clear sounds, such as whistles, in gold and noisy ones, such as wind, in cool gray, with brightness still showing loudness.

- It worked well on the made-up recording: low coos that nearly blend into the wind in plain starlight stood out.
- A sound counted as clear when it was 9 to 20 decibels stronger than the middle of the pitches around it, turning from gray to gold over that range.
- Fast, rising chirps came out gray where they moved quickest, so that has to be fixed first, perhaps by measuring shorter stretches of sound.
- Blues and violets would sink into the sky, and clay already marks the playing line and the moments.
- Try it on a real recording before deciding.

## References Dylan shared

What to borrow from each is a suggestion, not a decision.

- **[Dawn Chorus, "Bird songs to read along"](https://dawn-chorus.org/spectograms/)**: one short song at a time, printed in grainy dark ink with the fainter sounds in a warm second color.
  - Its second color is an idea to borrow, though in the sky the color can say how clear a sound is instead.
- **[Dawn Chorus Score](https://dawn-chorus.org/dawn-chorus-score/)**: a video in which the sun rises along a curve while each species has a row showing when it sings.
  - Borrow the rows: under the spectrogram, a line for each voice Dylan can name, showing when it's heard.
    Moments would then need an end as well as a start.
  - The sun hardly moves in two minutes, but a small mark could show where the recording falls in the morning or evening.
    That needs the time of day, and entries only have a date.
- **[The Cry Wolf Project, 3D spectrograms](https://www.thecrywolfproject.com/3d-spectrograms/)**: a howl as a landscape that can be turned, with time, pitch and height for loudness.
  - Borrow the ridges for the 3D step.
    Leave its rainbow colors and its long row of settings.
  - It draws only while playing, and its page says to use a larger screen than a phone.
    Ours should show the whole recording before it plays, and work on a phone.
- **[Chrome Music Lab, Spectrogram](https://musiclab.chromeexperiments.com/Spectrogram/)**: draws sound as it happens, from samples or the reader's microphone.
  - Borrow how directly the picture follows the sound, perhaps as ink that darkens as it's played.
    Leave the microphone, since the page is about Dylan's recordings.

## Left for last, or left out

- **Stereo position as a color**, for last and optional.
  Two channels mostly give only left and right, and the difference in phase is ambiguous at high pitches when the microphones are spaced apart.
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
- Does a recording belong on the home page, beside recent writing and the newest photograph?
- What should happen between marked moments and links in the text: are both needed?
