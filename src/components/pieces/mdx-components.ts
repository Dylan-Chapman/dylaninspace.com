/**
 * The components that an entry's MDX can use without importing them, such as
 * <Figure> and <WikiCard>, and the one that draws its Markdown images.
 */
import Figure from "./Figure.astro";
import WikiCard from "./WikiCard.astro";
import SepCard from "./SepCard.astro";
import InlineImage from "./InlineImage.astro";

export const mdxComponents = { Figure, WikiCard, SepCard, img: InlineImage };
