/** Remembers what a slow function has made, so the dev server makes each thing only once. */

/**
 * Makes something once for each key, and gives the same one back after that.
 * Call it at the top of a module that imports the code doing the making: the
 * dev server runs that module again when the code changes, which forgets
 * everything made by the old code.
 */
export function remembered<Args extends unknown[], Made>(
  make: (...args: Args) => Promise<Made>,
  keyOf: (...args: Args) => string,
) {
  const made = new Map<string, Promise<Made>>();
  return (...args: Args) => {
    const key = keyOf(...args);
    const before = made.get(key);
    if (before) return before;
    const making = make(...args);
    made.set(key, making);
    making.catch(() => made.delete(key));
    return making;
  };
}
