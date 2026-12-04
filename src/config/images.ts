export type PresetName =
  | "cover"
  | "contain"
  | "portrait"
  | "fullBleedContain"
  | "coverScrim";

export type OverlayConfig = {
  // Visual scrim layer over the image
  scrimClass: string;
  // Absolute container for overlay content
  containerClass: string;
  // Inner layout (width constraints + padding)
  innerClass: string;
  // Title and subtitle classes
  titleClass: string;
  subtitleClass: string;
  metaClass?: string;
};

export type StylePreset = {
  wrapperClass: string; // where aspect lives
  imgClass: string;
  sizes: string; // truthful to layout
  widths: number[]; // candidate caps per style
  overlay?: OverlayConfig; // optional overlay instructions
};

// B. PRESETS (container-aware by default)
const CONTENT_SIZES =
  "(min-width:1536px) 1280px, (min-width:1024px) 1024px, 100vw";

export const stylePresets: Record<PresetName, StylePreset> = {
  cover: {
    wrapperClass:
      "w-full max-w-screen-xl mx-auto overflow-hidden rounded-[15px] [aspect-ratio:5/3]",
    imgClass: "w-full h-full object-cover object-center",
    sizes: CONTENT_SIZES,
    widths: [480, 768, 960, 1200, 1600, 2000],
  },
  // Cover with a bottom scrim overlay for title/intro
  coverScrim: {
    wrapperClass:
      "relative w-full overflow-hidden [aspect-ratio:16/9] max-h-[64vh] min-h-[280px]",
    imgClass: "w-full h-full object-cover object-center",
    sizes: CONTENT_SIZES,
    widths: [480, 768, 960, 1200, 1600, 2000],
    overlay: {
      scrimClass:
        "pointer-events-none absolute inset-0 bg-gradient-to-t from-cosmos-dark-950/90 via-cosmos-dark-950/30 to-transparent",
      containerClass:
        "absolute inset-x-0 bottom-0 site-gutter max-w-prose prose lg:prose-xl mx-auto lg:px-0",
      innerClass: "w-full py-6 lg:py-8",
      titleClass: "text-white text-3xl md:text-4xl lg:text-5xl !mb-0",
      subtitleClass:
        "mt-2 md:mt-3 text-white/80 text-md md:text-lg [text-wrap:balance]",
      metaClass:
        "text-white/70 text-xs md:text-sm font-semibold uppercase tracking-[0.28em] mb-4 flex flex-wrap gap-x-2 items-center",
    },
  },
  contain: {
    wrapperClass:
      "w-full max-w-screen-xl mx-auto rounded-[15px] bg-cosmos-dark-900/90",
    imgClass: "w-full max-h-[80vh] object-contain",
    sizes: CONTENT_SIZES,
    widths: [768, 960, 1200, 1600, 2000, 2400],
  },
  portrait: {
    wrapperClass:
      "w-full max-w-screen-md mx-auto overflow-hidden rounded-[15px] [aspect-ratio:3/4]",
    imgClass: "w-full h-full object-cover",
    sizes: "(min-width:1024px) 768px, 100vw",
    widths: [480, 640, 768, 960, 1200],
  },
  // True full-bleed variant (honest 100vw)
  fullBleedContain: {
    wrapperClass: "w-screen mx-[calc(50%-50vw)] bg-cosmos-dark-900",
    imgClass: "w-full max-h-[80vh] object-contain",
    sizes: "100vw",
    widths: [768, 1200, 1600, 2000, 2400, 3200, 3840],
  },
} as const;
