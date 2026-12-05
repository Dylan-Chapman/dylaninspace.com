/** Every candidate form for entry glyphs, by name. Glyph studies only. */
import { cells, chords, diagram, harmonograph, ribbon, rings } from "./forms";
import { chart, flow, knot, moire, orrery, phyllotaxis, rosette, terrain } from "./more-forms";
import {
  phase,
  phaseAttractor,
  phaseCycle,
  phaseEcology,
  phaseEnergy,
  phaseLinear,
  phasePendulum,
  phaseSection,
  phaseWells,
} from "./phase-portraits";

export const forms = {
  ribbon,
  chords,
  diagram,
  cells,
  rings,
  harmonograph,
  phase,
  "phase-cycle": phaseCycle,
  "phase-wells": phaseWells,
  "phase-pendulum": phasePendulum,
  "phase-energy": phaseEnergy,
  "phase-ecology": phaseEcology,
  "phase-linear": phaseLinear,
  "phase-attractor": phaseAttractor,
  "phase-section": phaseSection,
  rosette,
  knot,
  terrain,
  orrery,
  phyllotaxis,
  flow,
  moire,
  chart,
};
export type Form = keyof typeof forms;

export interface Study {
  form: Form;
  name: string;
  about: string;
  /** Held up less well in review: kept for comparison, listed after the rest. */
  setAside?: boolean;
  /** The form can also draw from wider ranges, for choosing glyphs by hand. */
  wideRange?: boolean;
}

/** The forms in the order to show them, strongest first. */
export const studies: Study[] = [
  {
    form: "phase",
    name: "Phase portrait",
    about: "How a dynamical system moves through its states, drawn as a textbook would. The seed picks one of the systems below.",
    wideRange: true,
  },
  {
    form: "phase-cycle",
    name: "Limit cycle",
    about: "Van der Pol’s oscillator and FitzHugh and Nagumo’s neuron: every path winds onto one loop, with the nullclines dotted.",
    wideRange: true,
  },
  {
    form: "phase-wells",
    name: "Double well",
    about: "A damped particle settling into one of two valleys, or three in the wider range. The separatrices from the hilltops spiral between them.",
    wideRange: true,
  },
  {
    form: "phase-pendulum",
    name: "Pendulum",
    about: "Swinging, going over the top, or, with friction, settling in one of a row of valleys.",
    wideRange: true,
  },
  {
    form: "phase-energy",
    name: "Energy levels",
    about: "A particle in a valley of random shape. Each path is a level of energy, and the heavy ones pass through the hilltops.",
    wideRange: true,
  },
  {
    form: "phase-ecology",
    name: "Populations",
    about: "Predators and prey cycling around their balance, or two competing species living together or one winning.",
    wideRange: true,
  },
  {
    form: "phase-linear",
    name: "Linear flow",
    about: "The textbook gallery: saddles, nodes and spirals, with the straight-line paths drawn heavier.",
    wideRange: true,
  },
  {
    form: "phase-attractor",
    name: "Strange attractor",
    about: "One long path of a chaotic system, Lorenz’s, Rössler’s or Aizawa’s, seen from a seeded angle. The wider range adds Halvorsen’s.",
    wideRange: true,
  },
  {
    form: "phase-section",
    name: "Poincaré section",
    about: "Where the orbits of a kicked rotor land, step by step: smooth curves and islands, with chaos between them.",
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
    about: "Straight chords between points on a Lissajous curve, with the curve itself drawn over them.",
  },
  {
    form: "harmonograph",
    name: "Harmonograph",
    about: "The trace of two damped pendulums, slowly turning as they lose energy.",
  },
  {
    form: "cells",
    name: "Cells",
    about: "Radiolarian-like cells with spokes, pores and dotted rims, linked by threads.",
  },
  {
    form: "rings",
    name: "Contour rings",
    about: "The current glyph, redrawn with smooth curves through fewer points.",
  },
  {
    form: "terrain",
    name: "Terrain",
    about: "Contour lines of a small island with a few peaks.",
  },
  {
    form: "orrery",
    name: "Orrery",
    about: "Planets on eccentric orbits around a star, one orbit dotted, some planets with moons.",
  },
  {
    form: "chart",
    name: "Star chart",
    about: "A round patch of sky with a coordinate grid, stars in three sizes, and a figure joining the bright ones.",
  },
  {
    form: "rosette",
    setAside: true,
    name: "Rosette",
    about: "A spirograph curve with a lighter second pass inside it, like the engraved patterns on banknotes.",
  },
  {
    form: "knot",
    setAside: true,
    name: "Knot",
    about: "A torus knot drawn as a band of a few strands, seen at a tilt.",
  },
  {
    form: "diagram",
    setAside: true,
    name: "Diagram",
    about:
      "A wireframe sphere, an overlapping circle with the overlap hatched, and a dotted line with nodes.",
  },
  {
    form: "phyllotaxis",
    setAside: true,
    name: "Phyllotaxis",
    about: "Seeds packed at a fixed turn, as in a sunflower head, and joined along one family of spirals.",
  },
  {
    form: "flow",
    setAside: true,
    name: "Flow",
    about: "Evenly spaced streamlines around a few whirlpools, inside a round window.",
  },
  {
    form: "moire",
    setAside: true,
    name: "Moiré",
    about: "Two sets of rings with nearby centers, whose overlap draws broad soft bands.",
  },
];
