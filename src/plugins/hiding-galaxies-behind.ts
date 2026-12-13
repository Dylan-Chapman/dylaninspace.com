/** In the dev server, saves which galaxies behind a photographed object are hidden, as they're chosen in the viewer. */
import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { HIDING_ROUTE, withHidden } from "../utils/galaxies-behind.ts";

export function hidingGalaxiesBehind(): Plugin {
  return {
    name: "hiding-galaxies-behind",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(HIDING_ROUTE, async (request, response) => {
        if (request.method !== "POST") {
          response.statusCode = 405;
          return response.end();
        }
        let body = "";
        for await (const chunk of request) body += chunk;
        const { folder, simbad, hidden } = JSON.parse(body);
        // Only an entry's own behind.json inside the project can be changed.
        const root = path.resolve(server.config.root);
        const file = path.resolve(root, folder, "behind.json");
        const galaxies =
          file.startsWith(root + path.sep) && fs.existsSync(file)
            ? withHidden(
                JSON.parse(fs.readFileSync(file, "utf8")),
                simbad,
                Boolean(hidden),
              )
            : undefined;
        if (!galaxies) {
          response.statusCode = 404;
          return response.end();
        }
        fs.writeFileSync(file, JSON.stringify(galaxies, null, 2) + "\n");
        response.statusCode = 204;
        response.end();
      });
    },
  };
}
