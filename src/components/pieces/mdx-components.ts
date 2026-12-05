/**
 * The components that an entry's MDX can use without importing them, such as
 * <Figure> and <WikiCard>.
 */
import Figure from "./Figure.astro";
import WikiCard from "./WikiCard.astro";
import SepCard from "./SepCard.astro";

export const mdxComponents = { Figure, WikiCard, SepCard };
