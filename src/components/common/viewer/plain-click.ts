/** Tells a click that follows a link on this page from one that opens it elsewhere. */

/** Whether a click follows a link here, rather than in a new tab or window. */
export const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey;

/** Calls `open` in place of following a link, unless the reader opens the link elsewhere. */
export function onPlainClick(link: HTMLElement, open: () => void) {
  link.addEventListener("click", (event) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    open();
  });
}
