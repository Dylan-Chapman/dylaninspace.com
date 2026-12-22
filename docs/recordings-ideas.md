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
- The whole recording, what has played and what is still to come, is visible at once.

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
- With the low-cut filter off, wind and rumble stay in the recording, so expect dark ink along the bottom of the spectrogram.
- Peaks at -12 dBFS will sound quiet beside other things on the web.
  The spectrogram isn't affected, since its ink is measured against the recording's own loudest sounds.

## Order of work

1. **The page.**
   A short personal text, a play button, a flat spectrogram printed in ink on the paper, and a few moments Dylan has marked by hand.
   A first version of this is built.
   - Later, a link in the text could play a moment, the way `<PhotographLink>` opens something in a photograph.
2. **Zooming through timescales**, with slowed playback: the whole recording, then one chirp, then the pulses inside it, and perhaps the waveform.
   - Two minutes across 1,000 pixels is about 0.12 seconds per pixel, so working out the spectrogram in the browser while zooming seems feasible.
     It's untested, so try it on a phone early.
   - Pulses need a shorter analysis window than the full view: a short window tells apart sounds close together in time, and a long one tells apart sounds close together in pitch.
   - The math is in `scripts/spectrogram/`, since only a script uses it now.
     It needs no Node modules, so it can move to `src/utils/` when the browser needs it.
3. **A spectrogram landscape in 3D**, of time, pitch and loudness.
   - It starts flat, seen from above as the ordinary spectrogram, and the reader can tilt it.
     Starting in 3D would hide quiet sounds behind loud ridges and make pitch and time harder to read.

Also liked, with no place in the order yet:

- Playing only a chosen band of pitch and stretch of time, looped and slowed.
- A time-delay (phase space) drawing of the sound as the recording's glyph, since the site already has a phase-attractor form.
  It suits short, isolated sounds, with the delay tuned to their pitch.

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
  Compression removes some of the highest and quietest sounds.
  If so, the script could also make the compressed copy, so both come from the same file.
- Should the published copy be made louder, and by how much?
- Is the text before the player the right order when the text is long?
- Should the pitch scale have numbers, and if so, only when the reader asks for them?
- Does a recording belong on the home page, beside recent writing and the newest photograph?
- What should happen between marked moments and links in the text: are both needed?
