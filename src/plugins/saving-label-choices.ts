/** In the dev server, saves what's chosen in the viewer about an image's object labels to its folder's labels.json. */
import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import {
  LABEL_CHOICES_FILE,
  LABEL_CHOICES_ROUTE,
  withChoice,
  type LabelChoice,
  type LabelChoices,
} from "../utils/label-choices.ts";

const CHOICES: LabelChoice[] = ["hidden", "namesBelow"];

export function savingLabelChoices(): Plugin {
  return {
    name: "saving-label-choices",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(LABEL_CHOICES_ROUTE, async (request, response) => {
        if (request.method !== "POST") {
          response.statusCode = 405;
          return response.end();
        }
        let body = "";
        for await (const chunk of request) body += chunk;
        let asked;
        try {
          asked = JSON.parse(body);
        } catch {
          asked = {};
        }
        const { folder, choice, simbad, on } = asked;
        if (
          typeof folder !== "string" ||
          !CHOICES.includes(choice) ||
          typeof simbad !== "string"
        ) {
          response.statusCode = 400;
          return response.end();
        }
        // Only the labels.json of an entry's folder inside the project can be changed.
        const root = path.resolve(server.config.root);
        const entry = path.resolve(root, folder);
        if (
          !entry.startsWith(root + path.sep) ||
          !fs.existsSync(path.join(entry, "index.mdx"))
        ) {
          response.statusCode = 404;
          return response.end();
        }
        const file = path.join(entry, LABEL_CHOICES_FILE);
        const before: LabelChoices = fs.existsSync(file)
          ? JSON.parse(fs.readFileSync(file, "utf8"))
          : {};
        const after = withChoice(before, choice, simbad, Boolean(on));
        if (Object.keys(after).length)
          fs.writeFileSync(file, JSON.stringify(after, null, 2) + "\n");
        else fs.rmSync(file, { force: true });
        response.statusCode = 204;
        response.end();
      });
    },
  };
}
