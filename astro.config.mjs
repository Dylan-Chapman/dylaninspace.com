import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";
import tailwindcss from "@tailwindcss/vite";
import { inlineNotes } from "./src/plugins/inline-notes.js";
import { externalLinks } from "./src/plugins/external-links.js";
import { fileURLToPath } from "node:url";

// https://astro.build/config
export default defineConfig({
  integrations: [mdx()],
  markdown: {
    processor: satteri({
      mdastPlugins: [inlineNotes],
      hastPlugins: [externalLinks],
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
