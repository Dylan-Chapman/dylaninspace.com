/** The skies a recording's entry can put behind its landscape. */
export const SKIES = ["night", "dusk", "mist"] as const;
export type SkyName = (typeof SKIES)[number];
