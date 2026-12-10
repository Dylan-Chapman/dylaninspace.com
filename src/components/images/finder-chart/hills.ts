/**
 * The dusk sky's hills under the first panel of a finder chart, squashed to
 * a band 18 units tall whose farthest row rises and falls about the
 * horizon, as paths in the panel's units, farthest row first, and the
 * ground below them to the bottom of the panel.
 */
import { drawHorizon } from "@/components/art/horizon";
import { HORIZON, WIDE } from "@/utils/sky/horizon-view";

const BAND = 18;
const HILLS_TOP = HORIZON - 6.8;
const PANEL_BOTTOM = 100;

export function finderHills() {
  const hills = drawHorizon("finder-chart", []);
  // The paths themselves are rescaled, since an SVG transform would stretch
  // the hatching with them.
  const toView = (d: string) =>
    d.replace(
      /(-?[\d.]+) (-?[\d.]+)/g,
      (_, x, y) =>
        `${(Number(x) * WIDE) / hills.width} ${HILLS_TOP + (Number(y) * BAND) / hills.height}`,
    );
  return {
    rows: hills.hills.map(({ d }) => toView(d)),
    ground: `M0 ${HILLS_TOP + BAND - 0.1}H${WIDE}V${PANEL_BOTTOM}H0Z`,
  };
}
