/** What's chosen by hand in the dev server's viewer about an image's object labels, as its folder's labels.json saves it. */

/** Each list names objects and stars by their main names in SIMBAD. */
export interface LabelChoices {
  /** Galaxies and quasars behind that the site leaves out, such as one the photograph doesn't show clearly. */
  hidden?: string[];
  /** Objects and stars whose names go below their rings when there's room, rather than above, so they don't cover something worth seeing. */
  namesBelow?: string[];
}

export const LABEL_CHOICES = ["hidden", "namesBelow"] as const;

export type LabelChoice = (typeof LABEL_CHOICES)[number];

export const LABEL_CHOICES_FILE = "labels.json";

/** Where the dev server takes a choice being made or taken back. */
export const LABEL_CHOICES_ROUTE = "/_dev/label-choices";

/** The choices with one name added to a list or taken out of it. A list left empty is dropped, so the file holds only what was chosen. */
export function withChoice(
  choices: LabelChoices,
  choice: LabelChoice,
  simbad: string,
  on: boolean,
): LabelChoices {
  const others = (choices[choice] ?? []).filter((name) => name !== simbad);
  const names = on ? [...others, simbad] : others;
  const { [choice]: _, ...rest } = choices;
  return names.length ? { ...rest, [choice]: names } : rest;
}
