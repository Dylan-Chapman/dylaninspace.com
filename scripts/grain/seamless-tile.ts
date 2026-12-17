/** Makes a texture repeat without a line where its tiles meet. */

/**
 * Turns an RGBA image `size` pixels square into a tile `tile` pixels square
 * that repeats cleanly. The strip past the tile's right edge is faded in over
 * its left edge, and the strip past its bottom edge over its top edge, so
 * each edge continues into the next tile.
 *
 * Fading mixes the image's pixels into many new colors, which makes the saved
 * file much larger. So each faded pixel takes the nearest color the image
 * used at the same opacity. That is only right for faint textures, where a
 * small change of color barely changes what is drawn.
 */
export function seamlessTile(
  image: Uint8Array,
  size: number,
  tile: number,
): Buffer {
  const fade = size - tile;
  const faded = fadeDown(
    fadeAcross(premultiply(image), size, size, tile, fade),
    tile,
    size,
    tile,
    fade,
  );
  return matchDrawnColors(faded, image);
}

/**
 * Weights each color by its opacity, so a nearly clear pixel doesn't tint the
 * one it fades into.
 */
function premultiply(image: Uint8Array): Float32Array {
  const result = new Float32Array(image.length);
  for (let i = 0; i < image.length; i += 4) {
    const alpha = image[i + 3];
    for (let c = 0; c < 3; c++) result[i + c] = image[i + c] * alpha;
    result[i + 3] = alpha;
  }
  return result;
}

/** Fades the strip past the tile's right edge in over its left edge. */
function fadeAcross(
  image: Float32Array,
  width: number,
  height: number,
  tile: number,
  fade: number,
): Float32Array {
  const result = new Float32Array(tile * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < tile; x++) {
      const t = Math.min(1, x / fade);
      for (let c = 0; c < 4; c++) {
        const own = image[(y * width + x) * 4 + c];
        const past = t < 1 ? image[(y * width + x + tile) * 4 + c] : 0;
        result[(y * tile + x) * 4 + c] = past * (1 - t) + own * t;
      }
    }
  }
  return result;
}

/** Fades the strip past the tile's bottom edge in over its top edge. */
function fadeDown(
  image: Float32Array,
  width: number,
  height: number,
  tile: number,
  fade: number,
): Float32Array {
  const turned = transpose(image, width, height);
  return transpose(fadeAcross(turned, height, width, tile, fade), tile, width);
}

/** Swaps an image's rows and columns. */
function transpose(
  image: Float32Array,
  width: number,
  height: number,
): Float32Array {
  const result = new Float32Array(image.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      result.set(image.subarray(from, from + 4), (x * height + y) * 4);
    }
  }
  return result;
}

/** Gives each faded pixel the nearest color the image used at its opacity. */
function matchDrawnColors(faded: Float32Array, image: Uint8Array): Buffer {
  const colorsAtOpacity = new Map<number, Map<string, number[]>>();
  for (let i = 0; i < image.length; i += 4) {
    const alpha = image[i + 3];
    const colors = colorsAtOpacity.get(alpha) ?? new Map();
    const rgb = [...image.subarray(i, i + 3)];
    colors.set(rgb.join(), rgb);
    colorsAtOpacity.set(alpha, colors);
  }
  const allColors = [...colorsAtOpacity.values()].flatMap((colors) => [
    ...colors.values(),
  ]);
  const nearestDrawnColor = (color: number[], alpha: number) =>
    [...(colorsAtOpacity.get(alpha)?.values() ?? allColors)].reduce(
      (best, candidate) =>
        distance(candidate, color) < distance(best, color) ? candidate : best,
    );

  const result = Buffer.alloc(faded.length);
  for (let i = 0; i < faded.length; i += 4) {
    const alpha = Math.round(faded[i + 3]);
    if (alpha === 0) continue;
    const color = [0, 1, 2].map((c) => faded[i + c] / faded[i + 3]);
    result.set([...nearestDrawnColor(color, alpha), alpha], i);
  }
  return result;
}

const distance = (a: number[], b: number[]) =>
  a.reduce((sum, x, c) => sum + (x - b[c]) ** 2, 0);
