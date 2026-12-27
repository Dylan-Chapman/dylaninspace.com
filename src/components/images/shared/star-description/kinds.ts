/** What the panel says about each kind of star SIMBAD lists. */

/** A kind of star SIMBAD is sure of. */
export interface Kind {
  /** What to call it, below the star's name. */
  label: string;
  /** What being this kind means. */
  means?: string;
  /** Whether what it means is said only of a star with nothing else to say. */
  meansOnlyAlone?: boolean;
  /** The spectral types that what it means isn't true of. */
  exceptTypes?: RegExp;
  /** What a star of this kind does. */
  does?: string;
  /** What Gaia calls stars whose brightness changes for the same reason. */
  gaia?: string[];
  /** What the star does in more detail, by what Gaia calls it. */
  moreExactly?: Record<string, string>;
  /** Whether it's two stars too close to see apart. */
  closePair?: boolean;
}

/** What each kind of pulsing star does, by what Gaia calls it. */
const PULSATIONS = {
  "DSCT|GDOR|SXPHE": "It pulses gently, typically over hours or days.",
  BCEP: "Stars like this typically pulse every few hours.",
  CEP: "It swells and shrinks over days or weeks.",
  RR: "Stars like this usually pulse in less than a day.",
  LPV: "It swells and shrinks over months.",
};

const SPOTTED: Kind = {
  label: "a star with large spots",
  does: "The star dims as dark spots rotate into view.",
  gaia: ["RS", "SOLAR_LIKE"],
};
const PULSING_GIANT: Kind = {
  label: "a cool giant that swells and shrinks",
  does: PULSATIONS.LPV,
  gaia: ["LPV"],
};
const UNUSUAL_ELEMENTS: Kind = {
  label: "a star with unusual elements at its surface",
  means:
    "Its outer layers are probably calm enough for gravity to draw some elements down while light pushes others toward the surface.",
  // Stars this cool churn too much for that.
  exceptTypes: /^[GKMSC]/,
};

/**
 * The kinds, under SIMBAD's codes. A plain star, which SIMBAD lists as "*",
 * and any kind not here, has no kind in the panel.
 */
export const KINDS = {
  // Young stars
  "Y*O": {
    label: "a young star",
    means:
      "Stars this young may still be gathering gas from the cloud where they formed.",
    meansOnlyAlone: true,
  },
  "TT*": {
    label: "a young star like the Sun once was",
    means:
      "The Sun went through a stage like this while the planets were beginning to form.",
    meansOnlyAlone: true,
  },
  "Or*": { label: "a young star whose brightness varies" },
  "Ae*": { label: "a young hot star" },

  // Hot and massive stars
  "Em*": { label: "a star with glowing gas around it" },
  "Be*": {
    label: "a hot star throwing off gas",
    means:
      "A star like this spins very fast, which helps it throw gas into a disk around itself.",
  },
  "Ma*": { label: "a massive star" },
  "s*b": { label: "a blue supergiant" },
  "s*y": { label: "a yellow supergiant" },
  "s*r": { label: "a red supergiant" },

  // More than one star
  "**": { label: "a double or multiple star" },
  "SB*": {
    label: "a pair too close to see apart",
    means: "Shifts in the stars’ spectra reveal their orbit around each other.",
    closePair: true,
  },
  "El*": {
    label: "a close pair",
    does: "The two stars pull each other out of shape, so their light changes smoothly as they circle each other.",
    gaia: ["ELL"],
    closePair: true,
  },
  "EB*": {
    label: "an eclipsing pair",
    does: "We see the pair dim each time one star passes in front of the other.",
    gaia: ["ECL"],
    closePair: true,
  },
  "No*": {
    label: "a pair of stars that erupted as a nova",
    means:
      "A white dwarf pulled gas from its companion until the gas exploded, and for a while the pair shone thousands of times brighter.",
  },
  "Sy*": { label: "a white dwarf with a giant partner" },

  // Aging stars, and what they leave
  "RG*": {
    label: "a red giant",
    means:
      "The Sun will swell into a red giant like this in about five billion years.",
  },
  "HB*": { label: "an aging giant" },
  "Ev*": { label: "an aging star" },
  "AB*": { label: "an aging red giant" },
  "C*": {
    label: "a carbon star",
    means:
      "Its atmosphere holds more carbon than oxygen, and carbon-rich molecules there absorb much of its blue light, making the star look redder.",
  },
  "HS*": {
    label: "a hot subdwarf",
    means:
      "A hot subdwarf is usually what’s left of a red giant that lost most of its outer layers.",
  },
  "WD*": {
    label: "a white dwarf",
    means:
      "A white dwarf is a star’s leftover core, usually about the size of Earth.",
  },

  // Small stars
  "BD*": { label: "a brown dwarf" },
  "LM*": { label: "a small, cool star" },

  // Stars whose brightness changes
  "V*": { label: "a variable star" },
  "Ir*": { label: "a star whose brightness varies unevenly" },
  "Er*": { label: "a star that flares" },
  "RS*": SPOTTED,
  "BY*": SPOTTED,
  "Ro*": SPOTTED,
  "LP*": PULSING_GIANT,
  "Mi*": PULSING_GIANT,
  "Pu*": {
    label: "a pulsing star",
    does: "Its brightness changes as it swells and shrinks.",
    moreExactly: PULSATIONS,
  },
  "dS*": {
    label: "a gently pulsing star",
    does: "It pulses gently, typically over a few hours.",
    gaia: ["DSCT|GDOR|SXPHE"],
  },
  "gD*": {
    label: "a gently pulsing star",
    does: "It pulses gently, typically over about a day.",
    gaia: ["DSCT|GDOR|SXPHE"],
  },
  "bC*": {
    label: "a β Cephei star",
    does: PULSATIONS.BCEP,
    gaia: ["BCEP"],
  },
  "Ce*": {
    label: "a Cepheid",
    means:
      "The longer a Cepheid takes to brighten and fade, the more light it generally gives off.",
    does: PULSATIONS.CEP,
    gaia: ["CEP"],
  },
  "RR*": {
    label: "an RR Lyrae star",
    does: PULSATIONS.RR,
    gaia: ["RR"],
  },
  "Pe*": UNUSUAL_ELEMENTS,
  "a2*": {
    ...UNUSUAL_ELEMENTS,
    does: "Its brightness changes slightly as patches of unusual elements rotate into view.",
    gaia: ["ACV|CP|MCP|ROAM|ROAP|SXARI", "RS"],
  },

  // Listed for something other than what the star is
  "PM*": { label: "a star moving quickly across the sky" },
  X: { label: "a source of X-rays" },
  Rad: { label: "a source of radio waves" },
  NIR: { label: "a source of infrared light" },
} satisfies Record<string, Kind>;

/** The kinds SIMBAD isn't sure of, each with the kind the star may be. */
const POSSIBLE: Record<string, keyof typeof KINDS> = {
  "Y*?": "Y*O",
  "TT?": "TT*",
  "Ae?": "Ae*",
  "Be?": "Be*",
  "EB?": "EB*",
  "AB?": "AB*",
  "LP?": "LP*",
  "C*?": "C*",
  "WD?": "WD*",
  "bC?": "bC*",
  "Ce?": "Ce*",
  "RR?": "RR*",
  "Sy?": "Sy*",
};

/** What the panel says about a kind SIMBAD is sure of. */
export const knownKind = (code = "") =>
  (KINDS as Record<string, Kind | undefined>)[code];

/** What to call a star of this kind, such as "a young star" or "possibly a young star". */
export function kindLabel(code = "") {
  const possible = POSSIBLE[code];
  return possible
    ? `possibly ${KINDS[possible].label}`
    : knownKind(code)?.label;
}
