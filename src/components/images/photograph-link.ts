/** Where a link in an image's text opens the viewer: with the objects labeled, and one of them chosen. */
import { photoAddressOf, withLabels } from "./viewer/viewer-address";

/**
 * The viewer's address for a link in an image's text. `labeled` lists the
 * SIMBAD names of the objects the photograph labels, and is missing outside an
 * image's text. A name the photograph doesn't label stops the build, since the
 * link would open the viewer with nothing chosen.
 */
export function photographLinkAddress(
  object: string | undefined,
  labeled: string[] | undefined,
) {
  if (!labeled) {
    throw new Error(
      "<PhotographLink> works only in an image's text, since it opens that image's photograph.",
    );
  }
  if (object !== undefined && !labeled.includes(object)) {
    const known = labeled.length ? labeled.join(", ") : "none";
    throw new Error(
      `<PhotographLink object="${object}"> names an object the photograph doesn't label. ` +
        `Use its name in SIMBAD as the entry lists it under others, or as behind.json lists it. Labeled: ${known}.`,
    );
  }
  return withLabels(photoAddressOf({ object }), true);
}
