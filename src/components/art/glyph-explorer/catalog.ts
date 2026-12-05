/**
 * The glyph forms in the order the explorer lists them, strongest first, with
 * the names it shows them by. Glyph explorer only.
 */
import type { Form } from "@/utils/glyphs/glyph";

export interface Listed {
  form: Form;
  name: string;
  /** Held up less well in review: listed after the rest, in muted text. */
  setAside?: boolean;
  /** The form can also draw from wider ranges, for choosing glyphs by hand. */
  wideRange?: boolean;
}

export const listed: Listed[] = [
  { form: "phase", name: "Phase portrait", wideRange: true },
  { form: "phase-cycle", name: "Limit cycle", wideRange: true },
  { form: "phase-wells", name: "Double well", wideRange: true },
  { form: "phase-pendulum", name: "Pendulum", wideRange: true },
  { form: "phase-energy", name: "Energy levels", wideRange: true },
  { form: "phase-ecology", name: "Populations", wideRange: true },
  { form: "phase-linear", name: "Linear flow", wideRange: true },
  { form: "phase-attractor", name: "Strange attractor", wideRange: true },
  { form: "phase-section", name: "Poincaré section", wideRange: true },
  { form: "ribbon", name: "Ribbon" },
  { form: "chords", name: "String art" },
  { form: "harmonograph", name: "Harmonograph" },
  { form: "cells", name: "Cells" },
  { form: "rings", name: "Contour rings" },
  { form: "phyllotaxis", name: "Phyllotaxis", setAside: true },
  { form: "flow", name: "Flow", setAside: true },
];
