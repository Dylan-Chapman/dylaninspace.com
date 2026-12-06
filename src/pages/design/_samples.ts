// Sample entries for the dev-only specimen pages. The underscore keeps this
// file from becoming a page.
import rosette from "@/assets/images/rosette.jpg";

export const recent = [
  {
    title: "The boundaries of an individual",
    href: "#",
    kind: "Essay",
    date: new Date("2026-12-02"),
  },
  {
    title: "On the strangeness of experience",
    href: "#",
    kind: "Reflection",
    date: new Date("2026-11-18"),
  },
  {
    title: "A few notes on possibility",
    href: "#",
    kind: "Essay",
    date: new Date("2026-11-09"),
  },
];

export const archive = [
  {
    slug: "the-boundaries-of-an-individual",
    title: "The boundaries of an individual",
    date: new Date("2026-12-02"),
    kind: "Essay",
    length: "9 min read",
    excerpt:
      "At what point does a collection of interacting things become a thing in its own right?",
  },
  {
    slug: "a-few-notes-on-possibility",
    title: "A few notes on possibility",
    date: new Date("2026-11-09"),
    kind: "Essay",
    length: "4 min read",
    excerpt:
      "Some tentative thoughts on modal realism, alternate histories, and the shape of what could be.",
  },
  {
    slug: "on-the-subjective-worlds-of-others",
    title: "On the subjective worlds of others",
    date: new Date("2026-10-14"),
    kind: "Reflection",
    length: "14 min read",
    excerpt: "What might it be like to be a bat, a tree, or a bacterium?",
  },
  {
    slug: "rosette-nebula",
    title: "The Rosette Nebula",
    date: new Date("2025-03-01"),
    kind: "Image",
    excerpt: "Six nights of narrowband light from a nursery of young stars.",
  },
];

export const rosetteImage = {
  src: rosette,
  alt: "The Rosette Nebula in narrowband color: a ring of gold and teal gas around a dark, star-filled center.",
};

export const observationLog = [
  { label: "Object", value: "NGC 2237 · Caldwell 49" },
  { label: "Type", value: "Emission nebula + open cluster" },
  { label: "Filters", value: "SII · Hα · OIII (SHO)" },
  { label: "Sessions", value: "6 nights, Jan 2023" },
  { label: "Telescope", value: "AT115EDT" },
  { label: "Camera", value: "ASI1600MM Pro" },
  { label: "Mount", value: "Atlas EQ-G" },
  { label: "Site", value: "Oklahoma (backyard)" },
];
