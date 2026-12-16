/** The width of the file a browser chose from an image's `srcset`. */

/**
 * The width in pixels that `srcset` lists for `chosen`, the image's
 * `currentSrc`, or nothing if it isn't listed there. An image's
 * `naturalWidth` can't say this: for a file chosen by width, browsers divide
 * it by the screen's pixel density.
 */
export function srcsetWidth(srcset: string, chosen: string, base: string) {
  for (const candidate of srcset.split(",")) {
    const [url, descriptor] = candidate.trim().split(/\s+/);
    if (url && descriptor?.endsWith("w") && new URL(url, base).href === chosen)
      return Number(descriptor.slice(0, -1));
  }
  return undefined;
}
