export default {
  title: "Dylan Chapman",
  description:
    "Writing, photographs, and other attempts to understand this strange world.",
  url: "https://dylaninspace.com",
  place: "Oklahoma, Earth",
  coordinates: "35° N · 97° W",
  // The same latitude as a number, which must be north of the equator. It
  // sets how high an image's part of the sky gets and what's around it in
  // the finder chart's view from the ground.
  latitude: 35,
  // The same longitude as a number, west of Greenwich below zero. It sets
  // when midnight falls on a night of observing, for the moon that night.
  longitude: -97,
  // The site's own glyph, shown on the home page and drawn as the favicon.
  // Choose one in the glyph explorer and copy its form, seed and settings here.
  glyph: /** @type {import("./utils/glyphs/glyph").GlyphChoice} */ ({
    form: "phase-attractor",
    seed: "4ocb",
    wide: true,
  }),
};
