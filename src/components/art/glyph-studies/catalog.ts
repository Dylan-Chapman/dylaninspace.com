/**
 * Every form the glyph studies show, by name: the forms an entry's glyph can
 * take, and the ones still being considered. Glyph studies only.
 */
import { forms as glyphForms } from "@/utils/glyphs/glyph";
import { chart, diagram, orrery } from "./study-forms";

export const forms = { ...glyphForms, diagram, orrery, chart };
export type Form = keyof typeof forms;

export interface Study {
  form: Form;
  name: string;
  about: string;
  /** Held up less well in review: kept for comparison, listed after the rest. */
  setAside?: boolean;
  /** Not yet an entry's glyph: still being considered. */
  undecided?: boolean;
  /** The form can also draw from wider ranges, for choosing glyphs by hand. */
  wideRange?: boolean;
}

/** The forms in the order to show them, strongest first. */
export const studies: Study[] = [
  {
    form: "phase",
    name: "Phase portrait",
    about:
      "How a dynamical system moves through its states, drawn as a textbook would. The seed picks one of the systems below.",
    wideRange: true,
  },
  {
    form: "phase-cycle",
    name: "Limit cycle",
    about:
      "Van der Pol’s oscillator and FitzHugh and Nagumo’s neuron: every path winds onto one loop, with the nullclines dotted.",
    wideRange: true,
  },
  {
    form: "phase-wells",
    name: "Double well",
    about:
      "A damped particle settling into one of two valleys, or three in the wider range. The separatrices from the hilltops spiral between them.",
    wideRange: true,
  },
  {
    form: "phase-pendulum",
    name: "Pendulum",
    about:
      "Swinging, going over the top, or, with friction, settling in one of a row of valleys.",
    wideRange: true,
  },
  {
    form: "phase-energy",
    name: "Energy levels",
    about:
      "A particle in a valley of random shape. Each path is a level of energy, and the heavy ones pass through the hilltops.",
    wideRange: true,
  },
  {
    form: "phase-ecology",
    name: "Populations",
    about:
      "Predators and prey cycling around their balance, or two competing species living together or one winning.",
    wideRange: true,
  },
  {
    form: "phase-linear",
    name: "Linear flow",
    about:
      "The textbook gallery: saddles, nodes and spirals, with the straight-line paths drawn heavier.",
    wideRange: true,
  },
  {
    form: "phase-attractor",
    name: "Strange attractor",
    about:
      "One long path of a chaotic system, Lorenz’s, Rössler’s or Aizawa’s, seen from a seeded angle. The wider range adds Halvorsen’s.",
    wideRange: true,
  },
  {
    form: "phase-section",
    name: "Poincaré section",
    about:
      "Where the orbits of a kicked rotor land, step by step: smooth curves and islands, with chaos between them.",
    wideRange: true,
  },
  {
    form: "ribbon",
    name: "Ribbon",
    about:
      "Parallel strands follow a wandering closed loop and pinch together where the band twists.",
  },
  {
    form: "chords",
    name: "String art",
    about:
      "Straight chords between points on a Lissajous curve, with the curve itself drawn over them.",
  },
  {
    form: "harmonograph",
    name: "Harmonograph",
    about:
      "The trace of two damped pendulums, slowly turning as they lose energy.",
  },
  {
    form: "cells",
    name: "Cells",
    about:
      "Radiolarian-like cells with spokes, pores and dotted rims, linked by threads.",
  },
  {
    form: "rings",
    name: "Contour rings",
    about:
      "Contour lines around a deformed center. A glyph that isn’t given a form uses these.",
  },
  {
    form: "orrery",
    undecided: true,
    name: "Orrery",
    about:
      "Planets on eccentric orbits around a star, one orbit dotted, some planets with moons.",
  },
  {
    form: "chart",
    undecided: true,
    name: "Star chart",
    about:
      "A round patch of sky with a coordinate grid, stars in three sizes, and a figure joining the bright ones.",
  },
  {
    form: "diagram",
    undecided: true,
    setAside: true,
    name: "Diagram",
    about:
      "A wireframe sphere, an overlapping circle with the overlap hatched, and a dotted line with nodes.",
  },
  {
    form: "phyllotaxis",
    setAside: true,
    name: "Phyllotaxis",
    about:
      "Seeds packed at a fixed turn, as in a sunflower head, and joined along one family of spirals.",
  },
  {
    form: "flow",
    setAside: true,
    name: "Flow",
    about:
      "Evenly spaced streamlines around a few whirlpools, inside a round window.",
  },
];
