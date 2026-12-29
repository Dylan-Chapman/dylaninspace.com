/** Scatters the stars of a night sky from a seed, thicker along the Milky Way. */
import { r2, random, seedFrom } from "@/utils/random";

// Each kind's share of the stars, how wide they are in pixels, and how bright.
// Most are faint and only a few are bright, as in a real night sky.
const KINDS = [
  { share: 0.62, width: 1.3, opacity: 0.35 },
  { share: 0.27, width: 1.7, opacity: 0.55 },
  { share: 0.09, width: 2.2, opacity: 0.8 },
  { share: 0.02, width: 3, opacity: 0.95 },
];

/** The line the Milky Way runs along: a place on it, how far it drops for each pixel to the right, and how far it spreads to either side. */
interface Band {
  x: number;
  y: number;
  slope: number;
  spread: number;
}

interface Night {
  width: number;
  height: number;
  /** How many stars to scatter. Any that land above or below the picture are left out. */
  count: number;
  /** The share of them in the Milky Way. */
  share: number;
  band: Band;
}

/** The stars as one path for each brightness, drawn as dots by a round-ended stroke. */
export function starsIn(night: Night, seed: string) {
  const { width, height, count, share, band } = night;
  const { next } = random(seedFrom(seed));
  // Adding a few together makes most land near the middle of the band.
  const nearMiddle = () => (next() + next() + next()) / 1.5 - 1;
  const place = () => {
    const x = next() * width;
    if (next() > share) return [x, next() * height];
    const middle = band.y + (x - band.x) * band.slope;
    return [x, middle + nearMiddle() * band.spread];
  };
  return KINDS.map((kind) => {
    const places = Array.from(
      { length: Math.round(count * kind.share) },
      place,
    );
    const inside = places.filter(([, y]) => y >= 0 && y <= height);
    const d = inside.map(([x, y]) => `M${r2(x)} ${r2(y)}h0`).join("");
    return { d, width: kind.width, opacity: kind.opacity };
  });
}
