/** Draws a whole recording as a still landscape, without a browser, for the preview on its page. */
import { distancesOf, VIEWS } from "./camera";
import { mix } from "./glide";
import type { Light } from "./light";
import { LOOK } from "./look";
import type { Loudness } from "./loudness";
import { outlineWidthIn } from "./outline-width";
import { risenAt } from "./rise";
import {
  COOL_BETWEEN,
  CREST_BESIDE,
  CREST_CONTRAST,
  DROP,
  EDGE_DIRECTIONS,
  EDGE_STRENGTH,
  FULLY_HEARD,
  HAZE_BETWEEN,
  HIGHS_LIFT,
  LEVELS_OFF,
  OVERHEAD_CURVE,
  QUIET_CURVE,
  RIM,
  RIM_CURVE,
  SHINE_FROM_ABOVE,
  thickestHaze,
  wayToLamp,
  wayToReader,
} from "./shading";
import {
  COLUMNS_BEFORE_THINNING,
  roundedLoudness,
  SECONDS_PER_COLUMN,
  soundGrid,
  soundIn,
  type SoundGrid,
} from "./sound-grid";
import { stillView, surfaceSeen, wholeOf, type Surface } from "./still-surface";
import {
  endsAt,
  heightOf,
  LIGHT_AT_ENDS,
  smoothstep,
  SOLID_ENDS,
} from "./surface";

// Drawn this many times as large each way and then averaged, which smooths the
// edges of the ridges.
const FINER = 2;

/** A drawing's size in pixels, and about how wide it shows on the page. */
export interface Shape {
  width: number;
  height: number;
  shownWidth: number;
}

/**
 * The preview's shapes: one that fits a laptop's first screen with the title
 * under it, and one for a screen held upright.
 */
export const PREVIEW_SHAPES = {
  wide: { width: 2400, height: 940, shownWidth: 1200 },
  narrow: { width: 1200, height: 1200, shownWidth: 400 },
} satisfies Record<string, Shape>;

export type PreviewShape = keyof typeof PREVIEW_SHAPES;

/**
 * Red, green, blue and opacity for each pixel, from 0 to 255, row by row.
 * With `solid`, the light's shadows fill the dark parts, so nothing behind the
 * drawing shows through them.
 */
export function stillLandscape(
  loudness: Loudness,
  seconds: number,
  { width, height, shownWidth }: Shape,
  light: Light,
  solid = false,
) {
  const large = { width: width * FINER, height: height * FINER };
  const every = Math.round(
    seconds / SECONDS_PER_COLUMN / COLUMNS_BEFORE_THINNING,
  );
  const grid = soundGrid(roundedLoudness(loudness), Math.max(1, every));
  const surface = surfaceSeen(grid, seconds, large);
  const outlineWidth =
    (outlineWidthIn(shownWidth, LOOK.outlineWidth) * large.width) / shownWidth;
  const edgesAt = edgeFinder(surface, large, outlineWidth);
  const { size, camera } = stillView(width / height);
  const lightAt = soundLight(grid, seconds, size);
  const { nearest, farthest } = distancesOf(camera, size);
  const mostHaze = thickestHaze(light.haze.most, VIEWS.front);
  const [bright, dim, quiet, shadow, haze] = [
    light.bright,
    light.dim,
    light.quiet,
    light.shadow,
    light.haze.color,
  ].map(rgbOf);

  const total = new Float32Array(width * height * 4);
  for (let pixel = 0; pixel < surface.nearness.length; pixel++) {
    if (surface.nearness[pixel] === 0) continue;
    const row = Math.floor(pixel / large.width);
    const column = pixel % large.width;
    const { lit, cool } = lightAt(
      surface.frequency[pixel],
      surface.time[pixel],
      edgesAt(column, row),
    );
    const into =
      (Math.floor(row / FINER) * width + Math.floor(column / FINER)) * 4;
    const opacity = solid
      ? Math.max(lit, solidAt(surface.frequency[pixel]))
      : lit;
    const away = (1 / surface.nearness[pixel] - nearest) / (farthest - nearest);
    const hazy = mostHaze * smoothstep(...HAZE_BETWEEN, away);
    for (let i = 0; i < 3; i++) {
      const tint = mix(mix(dim[i], bright[i], lit * lit), quiet[i], cool);
      const seen = tint * lit + shadow[i] * (opacity - lit);
      total[into + i] += mix(seen, haze[i] * opacity, hazy);
    }
    total[into + 3] += opacity;
  }

  const drawing = new Uint8Array(total.length);
  for (let at = 0; at < total.length; at += 4) {
    const alpha = total[at + 3];
    for (let i = 0; i < 3; i++) {
      drawing[at + i] = Math.round(
        (alpha ? total[at + i] / alpha : bright[i]) * 255,
      );
    }
    drawing[at + 3] = Math.round((alpha / FINER ** 2) * 255);
  }
  return drawing;
}

/** A color written like "#eee3d0" as its red, green and blue, from 0 to 1. */
const rgbOf = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);

const solidAt = (frequency: number) =>
  smoothstep(...SOLID_ENDS, endsAt(frequency));

/** How much of what's around a pixel drops away behind it, and how much stands in front of it, each from 0 to 1. */
interface Edges {
  behind: number;
  inFront: number;
}

function edgeFinder(
  { nearness }: Surface,
  { width, height }: { width: number; height: number },
  reach: number,
) {
  const ways = Array.from({ length: EDGE_DIRECTIONS }, (_, i) => {
    const turn = (i * Math.PI) / EDGE_DIRECTIONS;
    const far = i % 2 === 0 ? reach : reach / 2;
    return [Math.cos(turn), Math.sin(turn)].map((way) => Math.round(way * far));
  });
  const nearnessAt = (column: number, row: number) =>
    nearness[
      Math.min(height - 1, Math.max(0, row)) * width +
        Math.min(width - 1, Math.max(0, column))
    ];
  return function edgesAt(column: number, row: number): Edges {
    const here = nearness[row * width + column];
    let behind = 0;
    let inFront = 0;
    for (const [x, y] of ways) {
      const drop =
        (2 * here -
          nearnessAt(column + x, row + y) -
          nearnessAt(column - x, row - y)) /
        (here * here);
      if (drop > DROP.faint) behind += smoothstep(DROP.faint, DROP.full, drop);
      if (-drop > DROP.faint)
        inFront += smoothstep(DROP.faint, DROP.full, -drop);
    }
    return {
      behind: Math.min(1, (EDGE_STRENGTH * behind) / EDGE_DIRECTIONS),
      inFront: Math.min(1, (EDGE_STRENGTH * inFront) / EDGE_DIRECTIONS),
    };
  };
}

/** Works out the light on a sound, as the moving landscape's shader does: how brightly it's lit, and how far it turns to the color of quiet sounds. */
function soundLight(grid: SoundGrid, seconds: number, size: readonly number[]) {
  const [lampX, lampY, lampZ] = wayToLamp(VIEWS.front);
  const [readerX, readerY, readerZ] = wayToReader(VIEWS.front);
  const fromAbove = readerY ** OVERHEAD_CURVE;
  const apart = { frequency: 1 / grid.rows, time: grid.step };
  const across = 4 * apart.frequency * size[0];
  const along = (4 * apart.time * size[2]) / seconds;
  const whole = wholeOf(seconds);
  const heightAt = (frequency: number, time: number) =>
    heightOf(soundIn(grid, frequency, time)) *
    risenAt(time, whole) *
    endsAt(frequency) *
    size[1];

  return function lightAt(frequency: number, time: number, edges: Edges) {
    const loud = soundIn(grid, frequency, time);
    const around = soundIn(grid, frequency, time, 1);
    const ends = endsAt(frequency);
    const risen = risenAt(time, whole) * ends;
    const heard = smoothstep(0, FULLY_HEARD, loud);
    const bright = heard * loud ** (QUIET_CURVE * (1 - HIGHS_LIFT * frequency));
    const beside = Math.min(
      1,
      around * CREST_BESIDE.share + CREST_BESIDE.least,
    );
    const above = Math.max(0, loud - around) / beside;
    const crest = 1 - Math.exp(-CREST_CONTRAST * above);

    // The way the surface faces, square to its slopes across and along time.
    const facingX =
      -along *
      (heightAt(frequency + apart.frequency, time) -
        heightAt(frequency - apart.frequency, time));
    const facingY = along * across;
    const facingZ =
      -across *
      (heightAt(frequency, time + apart.time) -
        heightAt(frequency, time - apart.time));
    const length = Math.hypot(facingX, facingY, facingZ);
    const toLamp =
      (facingX * lampX + facingY * lampY + facingZ * lampZ) / length;
    const toReader =
      (facingX * readerX + facingY * readerY + facingZ * readerZ) / length;
    const slopeShine = Math.max(0, (toLamp - lampY) / (1 - lampY));
    const shine = slopeShine + (SHINE_FROM_ABOVE - slopeShine) * fromAbove;
    const rim = (1 - Math.max(0, toReader)) ** RIM_CURVE;

    const shown =
      risen * bright * (LOOK.glow + LOOK.crests * crest) +
      LOOK.lamp * (bright * shine + RIM * rim) +
      LOOK.ground * (1 - heard);
    const body =
      (1 - Math.exp(-LEVELS_OFF * shown)) * (1 - LOOK.gap * edges.inFront);
    const outline = Math.min(1, edges.behind * LOOK.outline * bright * risen);
    const quiet = (1 - smoothstep(...COOL_BETWEEN, loud)) * (1 - outline);
    return {
      lit:
        (LIGHT_AT_ENDS + (1 - LIGHT_AT_ENDS) * ends) *
        (body + (1 - body) * outline),
      cool: LOOK.coolness * quiet,
    };
  };
}
