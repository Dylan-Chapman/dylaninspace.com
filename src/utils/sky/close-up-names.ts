/**
 * The names in a finder chart's close-up: the landmark "Finding it" starts
 * from, or a pointer toward it, and the brighter stars that have names,
 * each paired with its star.
 */
import type { Box } from "@/utils/boxes";
import {
  PANEL,
  boxOf,
  clamp,
  costOfCovering,
  inPanel,
  linesCross,
  namePlacer,
  pairKey,
  round,
  separation,
  starNames,
  type Circle,
  type Label,
  type Point,
  type Star,
} from "@/utils/sky/chart";
import { risesHighEnough, type Landmark } from "@/utils/sky/landmarks";
import { isInside } from "@/utils/sky/outline";

/** The font size of star names in the close-up, in the SVG's units. */
export const CLOSE_UP_NAME_SIZE = 4.4;

// How far a pointer to a landmark beyond the close-up sits from its edge, in
// the SVG's units.
const POINTER_INSET = 4;

/**
 * Places for a name just inside the panel's edge where a line from `from`
 * toward `toward` leaves it, with an arrow pointing that way: there first,
 * then further and further along the edge either side.
 */
function pointerTo(from: Point, toward: Point, text: string): Label[] {
  const [dx, dy] = [toward[0] - from[0], toward[1] - from[1]];
  const reach = (start: number, step: number) =>
    step === 0
      ? Infinity
      : ((step > 0 ? PANEL - POINTER_INSET : POINTER_INSET) - start) / step;
  const t = Math.min(reach(from[0], dx), reach(from[1], dy));
  const [x, y] = [from[0] + dx * t, from[1] + dy * t];
  // Arrows for each eighth of a turn, starting from right and going
  // counterclockwise, as the panel's y runs down.
  const arrows = ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"];
  const eighth = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4));
  const arrow = arrows[(eighth + 8) % 8];
  const pointsLeft = dx < -Math.abs(dy) / 2;
  const pointsRight = dx > Math.abs(dy) / 2;
  const anchor = pointsRight ? "end" : pointsLeft ? "start" : "middle";
  const alongTop = anchor === "middle";
  const withArrow = pointsLeft ? `${arrow} ${text}` : `${text} ${arrow}`;
  const halfWidth =
    boxOf({ x: 0, y: 0, text: withArrow, anchor }, CLOSE_UP_NAME_SIZE).right +
    1;
  return [0, -8, 8, -16, 16, -24, 24].map((shift) => ({
    x: round(alongTop ? clamp(x + shift, halfWidth, PANEL - halfWidth) : x),
    y: round(
      clamp(
        y + 1.5 + (alongTop ? 0 : shift),
        POINTER_INSET + 3,
        PANEL - POINTER_INSET,
      ),
    ),
    text: withArrow,
    anchor,
  }));
}

/**
 * The landmark "Finding it" starts from, whether the close-up takes it in,
 * and if not, a point in the panel in its direction.
 */
type PanelLandmark = Landmark & { reached: boolean; way?: Point };

/**
 * The names in the close-up, each clear of the others, the compass and the
 * photograph's frame, and off the stars and the constellations' lines where
 * there's room. The landmark's goes first, so it always finds room:
 * beside it when the panel takes it in, or else at the panel's edge
 * pointing toward it from the photograph, at `middle`. Then the names of
 * the brighter stars, leaving out the landmark's own stars, such as Alcyone
 * and Atlas in the Pleiades. Each name beside a star shares a key with
 * that star, and a group's name with each of its members, and the stars
 * are returned with the keys they share.
 */
export function closeUpNames({
  stars,
  figure,
  others,
  frame,
  compass,
  place,
  latitude,
  landmark,
  middle,
}: {
  stars: Circle[];
  figure: (Point | undefined)[][];
  others: (Point | undefined)[][];
  frame: Point[];
  compass: Box;
  place: (point: Point) => Point | undefined;
  latitude: number;
  landmark?: PanelLandmark;
  middle: Point;
}): { names: Label[]; stars: Star[] } {
  // A name can sit close beside the photograph's frame, but not across it
  // or inside it. A star on the photograph itself has nowhere clear beside
  // it, so its name only has to be mostly outside the frame, and clear of
  // its corners so it doesn't read as the photograph's label.
  const outsideFrame = (box: Box) =>
    !linesCross([[...frame, frame[0]]], box) &&
    !isInside([box.left, box.top], frame);
  const mostlyOutsideFrame = (box: Box) =>
    !isInside(
      [(box.left + box.right) / 2, (box.top + box.bottom) / 2],
      frame,
    ) &&
    frame.every(
      ([x, y]) =>
        x < box.left || x > box.right || y < box.top || y > box.bottom,
    );
  const names = namePlacer([PANEL, PANEL], stars, [compass], {
    isClear: outsideFrame,
    cost: costOfCovering({ stars, bold: figure, faint: others }),
  });
  const nameStar = (
    point: Point,
    name: string,
    { acrossFrame = false, members = [] as Point[] } = {},
  ) => {
    const placed = place(point);
    if (!placed || !inPanel(placed) || !risesHighEnough(point, latitude))
      return [];
    return names.beside(placed, name, CLOSE_UP_NAME_SIZE, {
      isClear: acrossFrame
        ? () => true
        : isInside(placed, frame)
          ? mostlyOutsideFrame
          : outsideFrame,
      pair: pairKey("star", name),
      members: members.map(place),
    });
  };
  // "Finding it" starts from the landmark, so its name goes in even if it
  // has to cross the photograph's frame.
  const nameLandmark = ({
    point,
    name,
    label,
    members,
    reached,
    way,
  }: PanelLandmark) => {
    const text = label ?? name;
    if (!reached)
      return way
        ? names.place(pointerTo(middle, way, text), CLOSE_UP_NAME_SIZE)
        : [];
    const beside = nameStar(point, text, { members });
    return beside.length > 0
      ? beside
      : nameStar(point, text, { acrossFrame: true, members });
  };

  return {
    names: [
      ...(landmark ? nameLandmark(landmark) : []),
      ...starNames.flatMap(([ra, dec, , name]) =>
        landmark && separation([ra, dec], landmark.point) < 1
          ? []
          : nameStar([ra, dec], name),
      ),
    ],
    stars: names.pairedStars(),
  };
}
