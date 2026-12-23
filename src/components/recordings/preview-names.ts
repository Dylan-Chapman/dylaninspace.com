/** Stands the moments' names over the still landscape on a recording's page. */
import { namesIn, standNames } from "./landscape/standing-names";

function placeNames(preview: HTMLElement) {
  const names = namesIn(preview).map((name) => ({
    name,
    tips: JSON.parse(name.element.dataset.tips!),
  }));
  const ridgesEnd = JSON.parse(preview.dataset.ridgesEnd!);
  const upright = matchMedia("(orientation: portrait)");

  new ResizeObserver(() => {
    const [width, height] = [preview.clientWidth, preview.clientHeight];
    const shape = upright.matches ? "narrow" : "wide";
    const shown = names.map(({ name, tips }) => {
      const { left, top } = tips[shape];
      return { name, tip: { x: left * width, y: top * height } };
    });
    const peaksEnd = ridgesEnd[shape] * height;
    standNames(shown, { width, peaksEnd, share: 1 });
    for (const { name } of names) name.element.style.visibility = "visible";
  }).observe(preview);
}

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording-preview]")
    .forEach(placeNames);
});
