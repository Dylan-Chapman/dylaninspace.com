/// <reference types="vitest/config" />
// Run the tests through the site's own Vite config, so they resolve `@/` and
// everything else the way the site does.
import { getViteConfig } from "astro/config";

export default getViteConfig({
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
