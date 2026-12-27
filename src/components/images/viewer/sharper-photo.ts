/** Shows the page's photograph in the viewer, then swaps in a sharper copy whenever the zoom needs more detail than the one showing. */
import { fileFor, type PhotoFile } from "@/utils/photo-files";
import { srcsetWidth } from "./srcset-width";

/**
 * Returns a function to call with how many pixels the photograph's longer
 * side covers on the screen, which loads the copy that's sharp enough.
 */
export function sharperPhoto(
  photo: HTMLImageElement,
  loading: HTMLElement,
  shown: HTMLImageElement | null,
  photograph: { width: number; height: number; files: PhotoFile[] },
  /** Resolves once the photograph is still, since changing its file on the move makes it stutter. */
  still: () => Promise<void>,
) {
  const loadingText = loading.textContent;
  let showing = 0;
  let wanted = 0;
  let failed = false;

  // The longer side of the page's file, which the viewer shows first.
  function longestShown(page: HTMLImageElement) {
    const width =
      srcsetWidth(page.srcset, page.currentSrc, document.baseURI) ??
      page.naturalWidth;
    return (
      (width * Math.max(photograph.width, photograph.height)) / photograph.width
    );
  }

  function load(file: PhotoFile) {
    wanted = file.longest;
    failed = false;
    loading.textContent = loadingText;
    loading.hidden = false;
    const copy = new Image();
    copy.src = file.src;
    copy
      .decode()
      .then(still)
      .then(() => {
        // A larger copy that arrived first stays.
        if (file.longest > showing) {
          photo.src = file.src;
          showing = file.longest;
        }
        if (!failed && showing >= wanted) loading.hidden = true;
      })
      .catch(() => {
        if (file.longest !== wanted) return;
        failed = true;
        loading.textContent = "The sharper photograph didn’t load.";
        // A later zoom tries again.
        wanted = showing;
      });
  }

  return (needed: number) => {
    if (!photo.src && shown?.currentSrc) {
      photo.src = shown.currentSrc;
      showing = longestShown(shown);
    }
    if (needed <= showing) return;
    const file = fileFor(photograph.files, needed);
    if (file.longest > Math.max(showing, wanted)) load(file);
  };
}
