/**
 * The glyph explorer's behavior in the browser: draws a grid of random seeds
 * for the chosen form, previews the chosen one, and keeps a shortlist. It
 * relies on the element ids in the explorer page. Glyph studies only.
 */
import { renderStudy } from "./render";
import { forms, type Form } from "./catalog";

type Pick = { form: Form; seed: string };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const controls = $<HTMLFormElement>("controls");
const seedInput = $<HTMLInputElement>("seed");
const candidates = $("candidates");
const status = $("status");
const shortlistSection = $("shortlist-section");
const shortlistList = $("shortlist");

const isForm = (value: string): value is Form => Object.hasOwn(forms, value);
// Seeds can come from the page address, so escape them before adding them to markup.
const esc = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const perPage = 24;

// Short random seeds, easy to read and type: four letters or digits.
const newSeed = () => {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return (n % 36 ** 4).toString(36).padStart(4, "0");
};
const moreSeeds = () => Array.from({ length: perPage }, newSeed);

const state = { form: "ribbon" as Form, seed: "", seeds: moreSeeds() };

// The page address names the chosen glyph, as #form/seed, so a choice can be
// reloaded or shared.
function readAddress(): Pick | undefined {
  try {
    const [form, ...rest] = decodeURIComponent(location.hash.slice(1)).split("/");
    const seed = rest.join("/");
    if (isForm(form) && seed) return { form, seed };
  } catch {
    // A malformed address shows the default instead.
  }
}

const draw = (pick: Pick, detail: "small" | "large", className: string) =>
  renderStudy(pick.form, pick.seed, { detail, class: className });

function renderCandidates() {
  candidates.innerHTML = state.seeds
    .map(
      (seed) =>
        `<li><button type="button" data-seed="${esc(seed)}" aria-pressed="${seed === state.seed}" ` +
        `class="group block w-full rounded-md p-1 text-ink-700 hover:bg-ink/5 aria-pressed:bg-ink/8 aria-pressed:ring-1 aria-pressed:ring-ink/40">` +
        draw({ form: state.form, seed }, "small", "w-full") +
        `<span class="label mt-1 block truncate normal-case text-ink-muted">${esc(seed)}</span></button></li>`,
    )
    .join("");
}

function markChosen() {
  for (const b of candidates.querySelectorAll<HTMLButtonElement>("button[data-seed]")) {
    b.setAttribute("aria-pressed", String(b.dataset.seed === state.seed));
  }
}

function renderChosen() {
  const pick = { form: state.form, seed: state.seed };
  $("large-paper").innerHTML = draw(pick, "large", "w-full");
  $("small-paper").innerHTML = draw(pick, "small", "w-full");
  $("large-sky").innerHTML = draw(pick, "large", "w-full");
  // Quoted, so a seed like "0042" or "yes" stays a string in YAML.
  $("snippet").textContent = `glyph:\n  form: ${pick.form}\n  seed: ${JSON.stringify(pick.seed)}`;
  if (document.activeElement !== seedInput) seedInput.value = pick.seed;
  history.replaceState(null, "", `#${pick.form}/${encodeURIComponent(pick.seed)}`);
}

function choose(seed: string) {
  state.seed = seed;
  markChosen();
  renderChosen();
}

// Switch to a pick's form, putting its seed first in the grid if it isn't there.
function show(pick: Pick) {
  state.form = pick.form;
  if (!state.seeds.includes(pick.seed)) state.seeds = [pick.seed, ...state.seeds].slice(0, perPage);
  controls.querySelector<HTMLInputElement>(`input[value="${pick.form}"]`)!.checked = true;
  renderCandidates();
  choose(pick.seed);
}

// The shortlist is saved in this browser, so picks from earlier visits are
// still there to compare.
const shortlistKey = "glyph-explorer-shortlist";
const loadShortlist = (): Pick[] => {
  try {
    return JSON.parse(localStorage.getItem(shortlistKey) ?? "[]").filter((p: Pick) => isForm(p.form));
  } catch {
    return [];
  }
};
let shortlist = loadShortlist();
const saveShortlist = () => localStorage.setItem(shortlistKey, JSON.stringify(shortlist));

function renderShortlist() {
  shortlistSection.hidden = shortlist.length === 0;
  shortlistList.innerHTML = shortlist
    .map(
      (p, i) =>
        `<li class="relative text-rose-200/85">` +
        `<button type="button" data-open="${i}" class="block w-full rounded-md p-1 hover:bg-starlight/5">` +
        draw(p, "small", "w-full") +
        `<span class="label mt-1 block normal-case text-ink-muted">${p.form} · ${esc(p.seed)}</span></button>` +
        `<button type="button" data-remove="${i}" class="label absolute top-0 right-0 px-2 py-1 text-ink-muted hover:text-ink" ` +
        `aria-label="Remove ${p.form} ${esc(p.seed)} from the shortlist">×</button></li>`,
    )
    .join("");
}

controls.addEventListener("submit", (e) => e.preventDefault());
controls.addEventListener("change", (e) => {
  const target = e.target as HTMLInputElement;
  if (target.name !== "form" || !isForm(target.value)) return;
  // The seeds stay the same, so one seed can be compared across forms.
  state.form = target.value;
  renderCandidates();
  renderChosen();
});
seedInput.addEventListener("input", () => {
  const seed = seedInput.value.trim();
  if (seed) choose(seed);
});

candidates.addEventListener("click", (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>("button[data-seed]");
  if (b?.dataset.seed) choose(b.dataset.seed);
});

$("more").addEventListener("click", () => {
  state.seeds = moreSeeds();
  renderCandidates();
  candidates.scrollIntoView({ block: "nearest" });
});

$("copy").addEventListener("click", async (e) => {
  const b = e.currentTarget as HTMLButtonElement;
  const snippet = $("snippet");
  try {
    await navigator.clipboard.writeText(snippet.textContent ?? "");
    b.textContent = status.textContent = "Copied";
  } catch {
    // Where the browser refuses clipboard access, select the text so it can
    // be copied by hand.
    getSelection()?.selectAllChildren(snippet);
    b.textContent = "Selected";
    status.textContent = "Couldn’t copy. The text is selected, so press Ctrl+C or ⌘C.";
  }
  setTimeout(() => (b.textContent = "Copy"), 1500);
});

$("keep").addEventListener("click", () => {
  const pick = { form: state.form, seed: state.seed };
  if (!shortlist.some((p) => p.form === pick.form && p.seed === pick.seed)) {
    shortlist = [...shortlist, pick];
    saveShortlist();
    renderShortlist();
  }
  status.textContent = `${pick.form} ${pick.seed} is on the shortlist`;
});

shortlistList.addEventListener("click", (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>("button");
  if (!b) return;
  if (b.dataset.remove) {
    shortlist = shortlist.filter((_, i) => i !== Number(b.dataset.remove));
    saveShortlist();
    renderShortlist();
  } else if (b.dataset.open) {
    show(shortlist[Number(b.dataset.open)]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

window.addEventListener("hashchange", () => {
  const pick = readAddress();
  if (pick) show(pick);
});

show(readAddress() ?? { form: "ribbon", seed: state.seeds[0] });
renderShortlist();
