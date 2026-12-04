/**
 * Theme color utilities and generated color scales
 *
 * This file generates consistent color scales from base colors (500 shade).
 * All scales follow a 50-950 pattern with perceptually uniform steps.
 */

// ============================================================================
// Types
// ============================================================================

export type ColorScale = {
  "50": string;
  "100": string;
  "200": string;
  "300": string;
  "400": string;
  "500": string;
  "600": string;
  "700": string;
  "800": string;
  "900": string;
  "950": string;
};

export type ColorScaleOptions = {
  /** Target lightness for shade 50 (0-100, default: 95) */
  lightestLightness?: number;
  /** Target lightness for shade 950 (0-100, default: 3) */
  darkestLightness?: number;
  /** Whether to maintain saturation across all shades (default: false) */
  maintainSaturation?: boolean;
  /** Saturation factor for light shades (default: 0.9) */
  lightSaturationFactor?: number;
  /** Saturation factor for dark shades (default: 0.95) */
  darkSaturationFactor?: number;
  /** Use custom aesthetic curve for better visual separation (default: false) */
  useAestheticCurve?: boolean;
};

type HSL = {
  h: number;
  s: number;
  l: number;
};

// ============================================================================
// Color Conversion Utilities
// ============================================================================

function hexToHSL(hex: string): HSL {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h: number, s: number;
  const l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
      default:
        h = 0;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 300 && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  const toHex = (val: number): string => {
    const hex = Math.round((val + m) * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// ============================================================================
// Color Scale Generator
// ============================================================================

/**
 * Easing function for aesthetic curve
 * Creates more separation in mid-tones, less in extremes
 */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Custom aesthetic distribution for better perceptual differences
 * Optimized for dark themes where 500-900 need clear visual separation
 */
function getAestheticLightnessDistribution(
  shade: number,
  baseLightness: number,
  lightestLightness: number,
  darkestLightness: number
): number {
  if (shade === 500) return baseLightness;

  if (shade < 500) {
    // Light shades: Use easing for smoother progression
    const ratio = (500 - shade) / 450;
    const eased = easeInOutCubic(ratio);
    return baseLightness + (lightestLightness - baseLightness) * eased;
  } else {
    // Dark shades: Custom curve for better separation
    // Map shades to custom positions for more usable mid-darks
    const customMap: Record<number, number> = {
      600: 0.2, // 20% darker than base
      700: 0.45, // More separation here
      800: 0.7, // Keep good distance
      900: 0.88, // Nearly darkest
      950: 1.0, // Darkest
    };

    const ratio = customMap[shade] || (shade - 500) / 450;
    const eased = easeInOutCubic(ratio);
    return baseLightness - (baseLightness - darkestLightness) * eased;
  }
}

/**
 * Generate a complete color scale from a base color.
 *
 * The base color becomes shade 500, with lighter shades (50-400) and
 * darker shades (600-950) generated with perceptually uniform steps.
 *
 * @param baseHex - The base color in hex format (e.g., '#221F3B')
 * @param options - Configuration options for the scale generation
 * @returns Complete color scale with shades 50-950
 *
 * @example
 * const primary = generateColorScale('#221F3B');
 * console.log(primary["500"]); // '#221F3B'
 * console.log(primary["50"]);  // Light variant
 * console.log(primary["950"]); // Dark variant
 *
 * @example
 * // With aesthetic curve for better dark theme separation
 * const dark = generateColorScale('#0A1A3F', { useAestheticCurve: true });
 */
export function generateColorScale(
  baseHex: string,
  options: ColorScaleOptions = {}
): ColorScale {
  const {
    lightestLightness = 95,
    darkestLightness = 3,
    maintainSaturation = false,
    lightSaturationFactor = 0.9,
    darkSaturationFactor = 0.95,
    useAestheticCurve = false,
  } = options;

  const base = hexToHSL(baseHex);
  const scale: Partial<ColorScale> = {};

  const steps: Array<{ key: keyof ColorScale; factor: number }> = [
    { key: "50", factor: 1.0 },
    { key: "100", factor: 0.9 },
    { key: "200", factor: 0.8 },
    { key: "300", factor: 0.7 },
    { key: "400", factor: 0.6 },
    { key: "500", factor: 0.5 },
    { key: "600", factor: 0.4 },
    { key: "700", factor: 0.3 },
    { key: "800", factor: 0.2 },
    { key: "900", factor: 0.1 },
    { key: "950", factor: 0.0 },
  ];

  steps.forEach(({ key }) => {
    const keyNum = parseInt(key);

    if (keyNum === 500) {
      scale[key] = baseHex.toUpperCase();
    } else {
      let targetLightness: number;
      let saturation = base.s;

      if (useAestheticCurve) {
        // Use custom aesthetic distribution
        targetLightness = getAestheticLightnessDistribution(
          keyNum,
          base.l,
          lightestLightness,
          darkestLightness
        );
      } else {
        // Use linear interpolation
        if (keyNum < 500) {
          const ratio = (500 - keyNum) / 450;
          targetLightness = base.l + (lightestLightness - base.l) * ratio;
        } else {
          const ratio = (keyNum - 500) / 450;
          targetLightness = base.l - (base.l - darkestLightness) * ratio;
        }
      }

      // Adjust saturation
      if (!maintainSaturation) {
        if (keyNum < 500) {
          const ratio = (500 - keyNum) / 450;
          saturation = base.s * (1 - ratio * (1 - lightSaturationFactor));
        } else {
          const ratio = (keyNum - 500) / 450;
          saturation = base.s * (1 - ratio * (1 - darkSaturationFactor));
        }
      }

      scale[key] = hslToHex(base.h, saturation, targetLightness);
    }
  });

  return scale as ColorScale;
}

// ============================================================================
// Cosmos Theme Colors
// ============================================================================

/**
 * Base colors for the Cosmos theme.
 * These are the 500 shades that all other shades are generated from.
 */
export const cosmosBaseColors = {
  primary: "#221F3B",
  secondary: "#4A6CF7",
  accent: "#FF5C8A",
  dark: "#0A1A3F", // Slightly lighter base for better range
} as const;

/**
 * Primary color scale - Deep purple/navy
 * Use for primary UI elements, buttons, and key interactions
 */
export const cosmosPrimary = generateColorScale(cosmosBaseColors.primary);

/**
 * Secondary color scale - Vibrant blue
 * Use for secondary actions, links, and highlights
 */
export const cosmosSecondary = generateColorScale(cosmosBaseColors.secondary);

/**
 * Accent color scale - Hot pink
 * Use for accents, attention-grabbing elements, and special highlights
 */
export const cosmosAccent = generateColorScale(cosmosBaseColors.accent);

/**
 * Dark color scale - Deep navy/black
 * Use for backgrounds, containers, and dark mode elements
 *
 * Uses aesthetic curve for better visual separation between shades.
 * Optimized for dark themes where 500-900 need clear distinctions.
 */
export const cosmosDark = generateColorScale(cosmosBaseColors.dark, {
  lightestLightness: 90,
  darkestLightness: 2,
  maintainSaturation: true,
  useAestheticCurve: true, // Better perceptual differences
});

/**
 * Complete Cosmos theme color palette
 */
export const cosmosTheme = {
  primary: cosmosPrimary,
  secondary: cosmosSecondary,
  accent: cosmosAccent,
  dark: cosmosDark,
} as const;

// ============================================================================
// Exports
// ============================================================================

export default cosmosTheme;
