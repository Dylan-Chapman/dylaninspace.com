/** Size the panel under the photograph without covering more than half the window. */
// Leave a little of the details visible below a short summary.
const PEEK = 28;

export function panelHeights(
  viewport: number,
  handle: number,
  summary: number,
  content: number,
) {
  const expanded = Math.min(content, Math.max(0, viewport / 2 - handle));
  const collapsed = Math.min(expanded, summary + PEEK);
  return { expanded, collapsed, scrollable: summary + PEEK > expanded };
}
