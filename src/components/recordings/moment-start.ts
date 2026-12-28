/** Where to start playing to hear a moment. */

// Long enough to hear a sound begin, and to see it rise in the landscape.
const LEAD_IN_SECONDS = 1;

export const momentStart = (at: number) =>
  Math.max(0, Math.round((at - LEAD_IN_SECONDS) * 100) / 100);
