const {
  cosmosPrimary,
  cosmosSecondary,
  cosmosAccent,
  cosmosDark,
} = require("./src/utils/theme-colors");

const withDefault = (scale) => ({ DEFAULT: scale["500"], ...scale });

// The cosmos-* palette/fonts are legacy tokens kept only so the inline-note
// and reference components still compile; replace them with the redesign tokens.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      boxShadow: {
        "cosmos-shadow": "0px 25px 50px -12px rgba(0, 0, 0, 0.3)",
      },
      fontFamily: {
        "cosmos-inter": ['"Inter"', "sans-serif"],
        "cosmos-space": ['"Space Grotesk"', "sans-serif"],
      },
      colors: {
        cosmos: {
          primary: cosmosPrimary,
          secondary: cosmosSecondary,
          accent: cosmosAccent,
          dark: cosmosDark,
        },
        "cosmos-primary": withDefault(cosmosPrimary),
        "cosmos-secondary": withDefault(cosmosSecondary),
        "cosmos-accent": withDefault(cosmosAccent),
        "cosmos-dark": withDefault(cosmosDark),
        "cosmos-white": "#FFFFFF",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
