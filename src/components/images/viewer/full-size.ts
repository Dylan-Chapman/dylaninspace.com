/** Shows the page's photograph while the full-size file downloads, then swaps it in. */
export function fullSizeLoader(
  photo: HTMLImageElement,
  loading: HTMLElement,
  shown: HTMLImageElement | null,
  fullSrc: string,
) {
  const loadingText = loading.textContent;
  let loaded = false;

  return () => {
    if (loaded) return;
    photo.src = shown?.currentSrc || fullSrc;
    loading.textContent = loadingText;
    loading.hidden = false;
    const full = new Image();
    full.src = fullSrc;
    full
      .decode()
      .then(() => {
        photo.src = fullSrc;
        loading.hidden = true;
        loaded = true;
      })
      .catch(() => {
        loading.textContent = "The full-size photograph didn’t load.";
      });
  };
}
