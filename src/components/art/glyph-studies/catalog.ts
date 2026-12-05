/** Every candidate form for entry glyphs, by name. Glyph studies only. */
import { cells, chords, diagram, harmonograph, phase, ribbon, rings } from "./forms";
import { chart, flow, knot, moire, orrery, phyllotaxis, rosette, terrain } from "./more-forms";

export const forms = {
  ribbon,
  chords,
  diagram,
  cells,
  rings,
  harmonograph,
  phase,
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
