import { defineConfig, fontProviders } from "astro/config";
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
  // Self-hosted at build time; nothing is loaded from a font CDN at runtime.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Newsreader",
      cssVariable: "--font-newsreader",
      weights: ["200 800"],
      styles: ["normal", "italic"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Georgia", "serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "EB Garamond",
      cssVariable: "--font-eb-garamond",
      weights: ["400 800"],
      styles: ["normal", "italic"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Georgia", "serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "IBM Plex Mono",
      cssVariable: "--font-plex-mono",
      weights: ["400", "500"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["ui-monospace", "monospace"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
