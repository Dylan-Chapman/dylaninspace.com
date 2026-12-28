/** Loads what a recording's landscape needs: its code and the spectrogram it's drawn from. */

/** Returns how to load them. They load only once, unless that fails, and then asking again tries again. */
export function landscapeFiles(spectrogram: string) {
  let loading: ReturnType<typeof load> | undefined;
  return () =>
    (loading ??= load(spectrogram).catch((error: unknown) => {
      loading = undefined;
      throw error;
    }));
}

async function load(src: string) {
  const [{ startLandscape }, spectrogram] = await Promise.all([
    import("./landscape"),
    fetchFile(src),
  ]);
  return { startLandscape, spectrogram };
}

async function fetchFile(src: string) {
  // The page's own pictures come first.
  const response = await fetch(src, { priority: "low" });
  if (!response.ok) throw new Error(`${src} answered ${response.status}`);
  return response.blob();
}
