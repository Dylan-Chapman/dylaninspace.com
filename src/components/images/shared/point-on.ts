/**
 * Where a pointer event happened on an element, in the element's own pixels.
 * On a page the reader has zoomed in on, the photo viewer is shrunk to fit the
 * screen, so its pixels are smaller than the page's.
 */
export function pointOn(
  element: HTMLElement,
  event: { clientX: number; clientY: number },
) {
  const box = element.getBoundingClientRect();
  const shrunk = element.clientWidth / box.width || 1;
  return {
    x: (event.clientX - box.left) * shrunk,
    y: (event.clientY - box.top) * shrunk,
  };
}
