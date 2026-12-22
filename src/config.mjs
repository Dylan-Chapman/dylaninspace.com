export default {
  title: "Dylan Chapman",
  description:
    "Writing, photographs, and other attempts to understand this strange world.",
  url: "https://dylaninspace.com",
  // Where the photographs are taken, as page text says it: "from Oklahoma".
  place: "Oklahoma",
  // The site's latitude in degrees, which must be north of the equator. It
  // sets how high an image's part of the sky gets and what's around it in
  // the finder chart's view from the ground.
  latitude: 36,
  // The site's longitude in degrees, west of Greenwich below zero. It sets
  // when midnight falls on a night of observing, for the moon that night.
  longitude: -97,
  // The site's own glyph, shown on the home page and drawn as the favicon.
  // Choose one in the glyph explorer and copy its form, seed and settings here.
  glyph: /** @type {import("./utils/glyphs/glyph").GlyphChoice} */ ({
    form: "phase-attractor",
    seed: "ugc9",
    wide: true,
    "hide-orbit": true,
  }),
};
