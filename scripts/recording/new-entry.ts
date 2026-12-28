/** Writes the index.mdx a new recording starts from, as a draft to fill in. */
import { stringify } from "yaml";

interface NewEntry {
  /** The name of the entry's folder, such as `the-creek-at-dawn`. */
  slug: string;
  recorded: Date;
  shared: Date;
}

export const newEntry = ({ slug, recorded, shared }: NewEntry) => `---
title: ${stringify(titleFrom(slug)).trim()}
# When it was first shared anywhere, here or elsewhere.
date: ${calendarDate(shared)}
# From the WAV's own date, so check it.
recorded: ${calendarDate(recorded)}
audio: ./${slug}.mp3
# What it sounds like, for someone who can't hear it.
sound: Not written yet.
log:
  Recorder: Olympus LS-10
# Shown only by the dev server until this line is removed. The template,
# _template.mdx in src/content/recordings, shows what else an entry can have.
draft: true
---
`;

function titleFrom(slug: string) {
  const words = slug.replaceAll("-", " ");
  return words[0].toUpperCase() + words.slice(1);
}

/** The day where the script is run, such as 2026-12-19, rather than the day in UTC. */
function calendarDate(date: Date) {
  const twoDigits = (number: number) => String(number).padStart(2, "0");
  return [
    date.getFullYear(),
    twoDigits(date.getMonth() + 1),
    twoDigits(date.getDate()),
  ].join("-");
}
