/** Say how hot, wide and bright a star is, combining the facts that explain each other. */
import { withCommas } from "@/utils/number-words";
import type { StarDetails } from "@/utils/stars";
import { present, sentence, type Sentence } from "./sentences";
import { compareWithSun, explainLight } from "./solar";
import { howHot } from "./temperature";

export function natureOf(details: StarDetails, redDwarf: boolean): Sentence[] {
  const heat = howHot(details);
  const light = explainLight(details, heat?.asHotAsTheSun);
  const size = sentence(
    "Width and luminosity",
    details.solar && compareWithSun(details.solar),
  );
  if (redDwarf)
    return present([
      sentence("Red dwarf", aboutRedDwarf(heat?.degreesCooler)),
      size,
    ]);
  return light ? [light] : present([heat, size]);
}

const aboutRedDwarf = (degreesCooler?: number) =>
  "It’s a red dwarf, the most common kind of star in our galaxy" +
  (degreesCooler
    ? `, with a surface about ${withCommas(degreesCooler)} degrees cooler than the Sun’s.`
    : ".");
