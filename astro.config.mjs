import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import tailwindcss from "@tailwindcss/vite";
import rehypeExternalLinks from "rehype-external-links";
import remarkInlineNotes from "./src/plugins/remark-inline-notes.js";
import { fileURLToPath } from "node:url";

// https://astro.build/config
export default defineConfig({
  integrations: [mdx()],
  markdown: {
    // The remark/rehype pipeline (GFM on by default) is kept because the
    // inline-note plugin emits MDX ESM/JSX nodes.
    processor: unified({
      remarkPlugins: [remarkInlineNotes],
      rehypePlugins: [
        [
          rehypeExternalLinks,
          { target: "_blank", rel: ["noopener", "noreferrer"] },
        ],
      ],
    }),
  },
  site: "https://dylaninspace.com",
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
