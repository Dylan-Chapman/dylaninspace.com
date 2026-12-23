/** Group the panel summaries for one photograph by the observation chosen. */
import type { APIRoute, GetStaticPaths } from "astro";
import { images, type ImageEntry } from "@/entries";
import {
  photographedName,
  starDetailsFileOf,
  starsWithDetails,
} from "@/astronomy";
import { starAt } from "@/components/images/shared/star-description/chosen-star";
import { textOf } from "@/components/images/shared/star-description/companions";
import {
  describeStar,
  starTag,
} from "@/components/images/shared/star-description/summary";

export const getStaticPaths = (async () => {
  if (!import.meta.env.DEV) return [];
  return (await images())
    .filter((image) => starDetailsFileOf(image))
    .map((image) => ({ params: { slug: image.id }, props: { image } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const image: ImageEntry = props.image;
  const { stars, details } = starsWithDetails(starDetailsFileOf(image)!);
  const main = {
    name: photographedName(image),
    galaxy: !!image.data.depth!.galaxy,
    distance: image.data.object!.distance!,
  };
  const groups = new Map<string, string[]>();
  details.forEach((detail, i) => {
    const star = starAt(stars, i, detail);
    const { kind, where, notable, companions, context, rule } = describeStar(
      star,
      main,
    );
    const key = rule ?? kind ?? "Distance only";
    const lines = groups.get(key) ?? [];
    lines.push(
      [
        detail.gaia,
        starTag(star),
        kind,
        where,
        notable,
        companions && textOf(companions),
        context,
      ]
        .filter(Boolean)
        .join("  "),
    );
    groups.set(key, lines);
  });
  const sections = [...groups].sort((a, b) => a[1].length - b[1].length);
  const heading = ([rule, lines]: [string, string[]]) =>
    `${rule} (${lines.length})`;
  return new Response(
    [
      image.data.title,
      sections.map(heading).join("\n"),
      ...sections.map((group) => heading(group) + "\n" + group[1].join("\n")),
    ].join("\n\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
