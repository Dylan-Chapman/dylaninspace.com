/** Shows the page's photograph in the viewer, then swaps in a sharper copy whenever the zoom needs more detail than the one showing. */
import { fileFor, type PhotoFile } from "@/utils/photo-files";

/**
 * Returns a function to call with how many pixels the photograph's longer
 * side covers on the screen, which loads the copy that's sharp enough.
 */
export function sharperPhoto(
  photo: HTMLImageElement,
  loading: HTMLElement,
  shown: HTMLImageElement | null,
  files: PhotoFile[],
) {
  const loadingText = loading.textContent;
  let showing = 0;
  let wanted = 0;

  function load(file: PhotoFile) {
    wanted = file.longest;
    loading.textContent = loadingText;
    loading.hidden = false;
    const copy = new Image();
    copy.src = file.src;
    copy
      .decode()
      .then(() => {
        // A larger copy that arrived first stays.
        if (file.longest > showing) {
          photo.src = file.src;
          showing = file.longest;
        }
        if (showing >= wanted) loading.hidden = true;
      })
      .catch(() => {
        if (file.longest !== wanted) return;
        loading.textContent = "The sharper photograph didn’t load.";
        // A later zoom tries again.
        wanted = showing;
      });
  }

  return (needed: number) => {
    if (!photo.src && shown?.currentSrc) {
      photo.src = shown.currentSrc;
      showing = Math.max(shown.naturalWidth, shown.naturalHeight);
    }
    if (needed <= showing) return;
    const file = fileFor(files, needed);
    if (file.longest > Math.max(showing, wanted)) load(file);
  };
}
