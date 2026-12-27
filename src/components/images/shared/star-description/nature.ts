/** Say what a star is: its kind, how hot it is, and how wide and bright beside the Sun. */
import { explainKind, tooBrightForWhiteDwarf } from "./classification";
import type { ChosenStar } from "./chosen-star";
import { compareGiantWithSun, compareWithSun } from "./solar";
import {
  type Heat,
  howHotByGaia,
  howHotForType,
  temperatureFromType,
} from "./temperature";

export function natureOf(
  star: ChosenStar,
  { redDwarf, varies }: { redDwarf: boolean; varies: boolean },
) {
  const { details } = star;
  const heat: Heat | undefined = temperatureFromType(details)
    ? { rule: "O star", text: howHotForType(details?.spectralType) }
    : howHotByGaia(details);
  const giant = details && compareGiantWithSun(details);
  const size = giant ?? (details?.solar && compareWithSun(details.solar));
  const kind = tooBrightForWhiteDwarf(star)
    ? undefined
    : explainKind(details?.kind, {
        hasObservation: !!heat || !!size || varies,
        varies,
      });
  return {
    text:
      [
        redDwarf ? aboutRedDwarf(heat?.degreesCooler) : !giant && heat?.text,
        size,
        kind,
      ]
        .filter(Boolean)
        .join(" ") || undefined,
    rules: [
      redDwarf && "Red dwarf",
      !giant && heat?.rule,
      giant ? "Giant" : size && "Width and luminosity",
      kind && "Classification " + details?.kind,
    ],
  };
}

const aboutRedDwarf = (degreesCooler?: number) =>
  "It’s a red dwarf, the most common kind of star in our galaxy" +
  (degreesCooler
    ? `, with a surface about ${degreesCooler.toLocaleString("en-US")} degrees cooler than the Sun’s.`
    : ".");
