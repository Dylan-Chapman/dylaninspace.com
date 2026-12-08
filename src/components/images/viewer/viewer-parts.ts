/** Returns a function that finds one of the viewer's parts by name: "zoom-in" finds [data-zoom-in]. */
export const partsOf =
  (viewer: ParentNode) =>
  <T extends HTMLElement = HTMLElement>(name: string) =>
    viewer.querySelector<T>(`[data-${name}]`)!;
