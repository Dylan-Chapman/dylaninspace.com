/** Brings a recording's player into view for a reader who chose something to play further down the page. */
export const scrollToPlayer = (recording: HTMLElement) =>
  recording.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  });
