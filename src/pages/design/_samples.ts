// Sample entries for the dev-only specimen pages. The underscore keeps this
// file from becoming a page.
import rosette from "@/assets/images/rosette.jpg";
import rosetteStarless from "@/assets/images/rosette-starless.jpg";
import { frontmatter as rosetteSample } from "../../../samples/images/the-rosette-nebula/index.mdx";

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

// The sample Rosette's 3D view, so the image shell shows it as an image
// page with star data does. Its stars and star details come from dev-only
// routes.
export const rosetteDepth = {
  starless: rosetteStarless,
  stars: "/design/samples/rosette-stars.bin",
  details: "/design/samples/rosette-stars",
  distance: rosetteSample.depth.distance as number,
  name: rosetteSample.depth.name as string,
};

export const rosettePlateSolve = rosetteSample["plate-solve"];

export const observationLog = [
  { label: "Object", value: "NGC 2237 · Caldwell 49" },
  { label: "Type", value: "Emission nebula and open cluster" },
  { label: "Telescope", value: "AT115EDT" },
  { label: "Camera", value: "ASI1600MM Pro, cooled to −15 °C" },
  {
    label: "Filters",
    value: "Chroma 3 nm SII, Astrodon 5 nm Hα, Chroma 3 nm OIII",
  },
  { label: "Mount", value: "Atlas EQ-G" },
  {
    label: "Guiding",
    value: "ASI290MM Mini through a ZWO off-axis guider",
  },
  {
    label: "Accessories",
    value: "ZWO focuser, ZWO filter wheel, HeaterDream3 dew heater",
  },
  { label: "Software", value: "N.I.N.A., GS Server, PHD2, PixInsight" },
  {
    label: "Settings",
    value: "Gain 50 for SHO and 0 for RGB, offset 15, bin 1×1",
  },
  {
    label: "Calibration",
    value:
      "50 darks for each exposure length, 25 flats and 25 flat darks for each session",
  },
  { label: "Site", value: "My backyard in Oklahoma" },
];

export const observationExposures = [
  { filter: "SII", sets: [{ frames: 33, seconds: 600 }] },
  { filter: "Hα", sets: [{ frames: 35, seconds: 600 }] },
  { filter: "OIII", sets: [{ frames: 34, seconds: 600 }] },
  { filter: "R", sets: [{ frames: 44, seconds: 90 }] },
  { filter: "G", sets: [{ frames: 42, seconds: 90 }] },
  { filter: "B", sets: [{ frames: 42, seconds: 90 }] },
];

export const observationNights = [
  "2023-01-08",
  "2023-01-09",
  "2023-01-10",
  "2023-01-13",
  "2023-01-14",
  "2023-01-16",
].map((night) => new Date(night));
