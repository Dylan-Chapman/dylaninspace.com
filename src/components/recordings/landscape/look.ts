/** The numbers to adjust for how the landscape looks, moving and still alike. All were matched by eye. */
export const LOOK = {
  /** How rounded sounds are, from 0 for just as they were recorded to 1. Even this little keeps ridges from breaking up into needles. */
  smoothness: 0.02,
  /** How bright quieter sounds are beside loud ones, from 0 to 1. */
  quietSounds: 1,
  /** How much brighter higher frequencies are, since they're usually quieter, from 0 to 1. */
  highs: 1,
  /** How much sounds glow, whichever way they face. */
  glow: 0.3,
  /** How much more sounds glow where they stand above those around them. */
  crests: 0.7,
  /** How far around a sound it's compared with to find the crests, in columns of time and rows of frequency. */
  crestReach: { columns: 5, rows: 6 },
  /** How bright the line along the top of each ridge is, from 0 to 1. */
  outline: 1,
  /** How far the outline and the gap reach from a ridge's edge in a large view, in pixels. */
  outlineWidth: 2.5,
  /** How dark the landscape is just behind each ridge, from 0 to 1. */
  gap: 0.8,
  /** How bright silent ground is. It shows how far the frequencies reach and what the ridges stand on, but much fainter it looks like a smudge on the page. */
  ground: 0.045,
  /** How strongly a low lamp shines across the landscape. */
  lamp: 0.4,
  /** Where the lamp is around the reader's view, in degrees: 0 is behind the landscape, -90 to the left and 180 behind the reader. */
  lampFrom: -110,
  /** How high the lamp is, from 0 at the ground to 1 straight overhead. */
  lampHeight: 0.3,
  /** How far quieter sounds turn from the text's color to the cool one, from 0 to 1. */
  coolness: 0.5,
  /** Red, green and blue, from 0 to 1. */
  coolColor: [0.6, 0.68, 0.92],
} as const;
