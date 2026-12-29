/** The skies a recording's landscape can have behind it. */
export const SKIES = ["night"] as const;

export type Sky = (typeof SKIES)[number];
