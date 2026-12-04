// Sätteri hast plugin: open absolute http(s) links in a new tab.
// Replaces rehype-external-links.

const isExternal = (href) =>
  typeof href === "string" && /^https?:\/\//i.test(href);

/** @type {import("satteri").HastPluginDefinition} */
export const externalLinks = {
  name: "external-links",
  element: {
    filter: ["a"],
    visit(node, ctx) {
      if (!isExternal(node.properties?.href)) return;
      ctx.setProperty(node, "target", "_blank");
      ctx.setProperty(node, "rel", ["noopener", "noreferrer"]);
    },
  },
};
