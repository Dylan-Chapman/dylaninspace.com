/**
 * Show today's moon wherever a page draws it. Pages are built ahead of time,
 * so without this they would show the moon on the day the site was built.
 *
 * Inside each element marked data-moon, this updates the lit part of the
 * disc (data-moon-lit), the phase name (data-moon-name), how much is lit
 * (data-moon-illum), and which of the eight phases is today's
 * (data-moon-step="0" to "7", marked data-today). Importing it is enough.
 */
import { moonPath, moonPhase } from "./moon";

function showTodaysMoon() {
  const phase = moonPhase(new Date());
  for (const moon of document.querySelectorAll("[data-moon]")) {
    for (const lit of moon.querySelectorAll("[data-moon-lit]")) {
      lit.setAttribute("d", moonPath(phase.age));
    }
    for (const name of moon.querySelectorAll("[data-moon-name]")) {
      name.textContent = phase.name;
    }
    for (const illum of moon.querySelectorAll("[data-moon-illum]")) {
      illum.textContent = `${phase.illuminationPct}% illuminated`;
    }
    for (const step of moon.querySelectorAll<HTMLElement>("[data-moon-step]")) {
      step.toggleAttribute(
        "data-today",
        Number(step.dataset.moonStep) === phase.step,
      );
    }
  }
}

// Astro sends this after the first load and after each page transition.
document.addEventListener("astro:page-load", showTodaysMoon);
