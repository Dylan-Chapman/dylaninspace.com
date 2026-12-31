/**
 * The site's entries and its own text, each written as Markdown or MDX in
 * src/content/. A file whose name starts with an underscore is left out, so
 * the templates in each folder never become entries.
 *
 * Built with `--mode samples`, the site's entries are the sample entries in
 * samples/ instead, so a build can check pages that the site doesn't have
 * entries for yet.
 */
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { forms, type Form } from "@/utils/glyphs/glyph";
import { parseExposure } from "@/utils/exposures";
import { HIGHEST_HERTZ, LOWEST_HERTZ } from "@/utils/frequency-scale";
import { SKIES } from "@/utils/recording-skies";
import { dampingSchema } from "./damping-schema";

/** Frames of one length, written as how many times how long, such as 33x10m. */
const exposure = z
  .string()
  .refine((text) => parseExposure(text) !== undefined, {
    message: "Write an exposure as frames x length, such as 33x10m or 44x90s.",
  })
  .transform((text) => parseExposure(text)!);

/**
 * Where an object is on the photograph, as an ellipse in the pixels its
 * plate solve was measured in: its middle, its whole width and height, and
 * how many degrees it's turned clockwise. Give it when the catalog has no
 * size for the object, or one that doesn't match what the photograph shows;
 * the dev server's viewer can draw it by hand and copy it from there. The side
 * view cuts the object out along it, and the viewer's labels and 3D view
 * outline the other objects with it.
 */
const outline = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  angle: z.number().optional(),
});

/**
 * An object's number in the Sharpless catalog of glowing hydrogen clouds,
 * such as 229 for Sh2-229. Give it when SIMBAD keeps the cloud apart from the
 * object, so `npm run catalog` can find the cloud's size and the page can add
 * its name.
 */
const sharpless = z.number().int().positive().optional();

/** What every entry has, whether it's a piece, an image or a recording. */
const entry = {
  title: z.string(),
  /** A line under the title saying more. */
  subtitle: z.string().optional(),
  /**
   * When it was published, or for an image or a recording, when it was first
   * shared anywhere.
   */
  date: z.coerce.date(),
  /** One sentence about the entry, shown in lists and in links shared elsewhere. */
  description: z.string().optional(),
  /** Words that say what the entry is or is about, such as "essay" or "nebula". */
  tags: z.array(z.string()).default([]),
  /**
   * Entries to link at the end of the page, by their addresses, such as
   * `photography/the-rosette-nebula`. Each of them links back, so only one of
   * the two needs to name the other.
   */
  related: z.array(z.string()).default([]),
  /** Shown only by the dev server, so an entry can be written before it's published. */
  draft: z.boolean().default(false),
  /**
   * A glyph chosen in the glyph explorer. Without one, the entry's glyph is
   * drawn from its slug in the default form.
   */
  glyph: z
    .object({
      form: z.enum(Object.keys(forms) as [Form, ...Form[]]),
      seed: z.string(),
      wide: z.boolean().default(false),
      "hide-orbit": z.boolean().default(false),
    })
    .optional(),
};

const entries =
  import.meta.env.MODE === "samples" ? "./samples" : "./src/content";

const writing = defineCollection({
  loader: glob({ base: `${entries}/writing`, pattern: "**/[^_]*.mdx" }),
  schema: z.object(entry),
});

const images = defineCollection({
  loader: glob({ base: `${entries}/images`, pattern: "**/[^_]*.mdx" }),
  schema: ({ image }) =>
    z
      .object({
        ...entry,
        /** The photograph, shown as wide as the page. */
        image: image(),
        /** What the photograph shows, for someone who can't see it. */
        alt: z.string(),
        /** For astrophotography, what the photograph shows. */
        object: z
          .object({
            /**
             * The kind of object, such as `Spiral galaxy`, shown on a line
             * under the title with its names. An image that lists `others`
             * needs it, since the viewer's panel for the object gives it.
             */
            type: z.string().optional(),
            /**
             * What running text calls it, such as `the Rosette Nebula`, when
             * the title names more than the object. The labels, "In the sky",
             * the side view and the 3D view name it so. Without it, they use
             * the title.
             */
            name: z.string().optional(),
            /**
             * The catalog names people know it by, such as `[M101, NGC 5457]`.
             * The page adds its Sharpless name when `npm run catalog` finds one.
             */
            names: z.array(z.string()).optional(),
            /**
             * The name SIMBAD knows it by, such as `M 101` or `NAME Rosette
             * Nebula`. With a distance, the page says how large it is, from
             * the size on the sky that `npm run catalog -- <the entry's
             * folder>` fetches from a catalog.
             */
            simbad: z.string().optional(),
            sharpless,
            /**
             * How far away it is, in light-years. The 3D view needs it, and
             * so does its size.
             */
            distance: z.number().positive().optional(),
            outline: outline.optional(),
            /**
             * Other objects in the photograph worth pointing out, each by the
             * name SIMBAD knows it by and its kind, written as the heading's
             * `type` would be, such as `simbad: NGC 5474` and `type: Dwarf
             * spiral galaxy`. "In the sky" says where each is on the
             * photograph and how far away, and the 3D view lets the reader
             * choose it. `npm run catalog` fetches them, and suggests more.
             * Each is placed at its `distance` in light-years when it has
             * one, and otherwise at the middle of SIMBAD's distances, which
             * can lag behind newer measurements.
             */
            others: z
              .array(
                z.object({
                  simbad: z.string(),
                  /**
                   * What running text calls it, such as `the Tadpoles
                   * Nebula`, when people know it better by that than by its
                   * catalog name. The labels, "In the sky" and the side view
                   * name it so. Without it, they use its catalog name.
                   */
                  name: z.string().optional(),
                  sharpless,
                  type: z.string(),
                  distance: z.number().positive().optional(),
                  outline: outline.optional(),
                  /**
                   * Leaves it out of the side view, for an object that's part
                   * of another one listed, such as the cluster that lights a
                   * nebula, so it doesn't get a layer of its own.
                   */
                  "hide-in-side-view": z.boolean().optional(),
                  /**
                   * Lets the 3D view travel to this object alone, at its own
                   * distance, through a crop of the photograph around it, for
                   * an object far nearer or farther than the photographed
                   * one. It needs the object's `distance`.
                   */
                  "trip-in-3d": z.boolean().optional(),
                  /**
                   * Shares the trip of another object, given by its `simbad`
                   * name, for two so close together on the photograph that
                   * the reader would drift from one's trip to the other's.
                   * The trip goes midway between their distances.
                   */
                  "trip-in-3d-with": z.string().optional(),
                }),
              )
              .optional(),
          })
          .optional(),
        /**
         * The observation log of an astrophotography image, in the order to
         * show it, such as `Telescope: AT115EDT`. The page adds the moon on the
         * nights it was taken.
         */
        log: z.record(z.string(), z.string()).optional(),
        /**
         * For astrophotography, the frames taken through each filter, as how
         * many times how long, such as `SII: 33x10m` or `R: 44x90s`, or a
         * list of them for frames of several lengths, such as
         * `SII: [18x10m, 38x15m]`. The log lists them with each filter's total
         * and the total exposure.
         */
        exposures: z
          .record(
            z.string(),
            z
              .union([exposure, z.array(exposure).min(1)])
              .transform((sets) => [sets].flat()),
          )
          .transform((exposures) =>
            Object.entries(exposures).map(([filter, sets]) => ({
              filter,
              sets,
            })),
          )
          .optional(),
        /**
         * When the photograph was taken: a date, or a list of them for several
         * nights. For a night, give the date of its evening. The page shows the
         * span of nights under the title, and an observation log shows the moon
         * on each.
         */
        taken: z
          .union([z.coerce.date(), z.array(z.coerce.date())])
          .transform((taken) => [taken].flat())
          .optional(),
        /**
         * For astrophotography, where the photograph points on the sky, from a
         * plate solve: the reference pixel (CRPIX), its right ascension and
         * declination in degrees (CRVAL), and the degrees each pixel spans
         * (CD). The observation log shows where that is, and the 3D view
         * needs it. The names are a FITS header's, but pixels are counted as
         * PixInsight's astrometric solution counts them: from the photograph's
         * top-left corner, with y increasing downward. `npm run stars` checks
         * it against the photograph. NAXIS1 and NAXIS2 are the width and
         * height of the photograph it was measured on, so that a larger or
         * smaller copy uploaded later keeps it, and the outlines, in place.
         */
        "plate-solve": z
          .object({
            NAXIS1: z.number().int().positive(),
            NAXIS2: z.number().int().positive(),
            CRPIX1: z.number(),
            CRPIX2: z.number(),
            CRVAL1: z.number(),
            CRVAL2: z.number(),
            CD1_1: z.number(),
            CD1_2: z.number(),
            CD2_1: z.number(),
            CD2_2: z.number(),
          })
          .optional(),
        /**
         * For astrophotography, what the 3D view needs, along with the plate
         * solve and the object's distance, to place the photograph and the
         * stars in front of and behind it. After filling them in, run
         * `npm run stars -- <the entry's folder>` to fetch the stars.
         */
        depth: z
          .object({
            /**
             * Turn on when the photographed object is another galaxy, so the
             * 3D view calls the space in front of it intergalactic, and the
             * star script leaves out the galaxy's own knots. Leave it off for
             * anything in our own galaxy, even far beyond its other stars,
             * such as the globular cluster NGC 2419.
             */
            galaxy: z.boolean().optional(),
            /** The photograph with its stars removed, at the same size. */
            starless: image(),
            /**
             * The faintest Gaia magnitude to save stars to, for a photograph
             * with so many that `stars.bin` is slow to load. Stars SIMBAD
             * lists, and those around an object with a trip in 3D, are saved
             * however faint they are.
             */
            "faintest-star": z.number().optional(),
          })
          .optional(),
        /**
         * What's worth finding in the photograph, three to seven things the
         * viewer lists and goes through in this order, each with why. Pick
         * ones the reader can see in the photograph.
         */
        "worth-finding": z
          .array(
            z
              .object({
                /** What the list calls it, such as "18 Aurigae and the star beside it". */
                name: z.string(),
                /** A sentence or two on why it's worth finding. */
                why: z.string(),
                /** The star's name, or a pair's separated by a comma, with the one to describe first. */
                star: z.string().optional(),
                /** The object's name in SIMBAD. */
                object: z.string().optional(),
                /** The outline of a place no catalog lists, such as a pillar in a nebula. */
                outline: outline.optional(),
                /** A paper about it that anyone can read, credited as "Li et al. (2006)". */
                paper: z.object({ by: z.string(), href: z.url() }).optional(),
                /** The title of its English Wikipedia article, or of one about its kind, when no catalog gives one. */
                wikipedia: z.string().optional(),
                /** Leaves it out of the 3D view, for something made of a star and what's around it, which would come apart there. */
                "photograph-only": z.boolean().optional(),
              })
              .refine(
                ({ star, object, outline }) => star || object || outline,
                {
                  message:
                    "Something worth finding needs its star, object or outline.",
                },
              ),
          )
          .min(3)
          .max(7)
          .optional(),
        /**
         * For astrophotography, a view in the viewer that pulls the
         * photograph apart along the line from Earth, placing each object
         * the entry lists at its distance. It needs the plate solve, the
         * object's distance, and its outline, from the object's `outline`
         * or from what `npm run catalog` fetched. A `<PhotographLink side>`
         * in the text opens it.
         */
        "side-view": z
          .object({
            /** What the side view shows, for someone who can't see it. */
            alt: z.string(),
            /** How many degrees to the side it's seen from: farther for layers close together along the axis. */
            turn: z.number().optional(),
            /** Opens it with its stars hidden, for clouds they'd veil; the reader can turn them on. */
            "hide-stars": z.boolean().optional(),
          })
          .optional(),
      })
      .refine((data) => !data.depth || data["plate-solve"], {
        message: "An image with depth needs a plate-solve too.",
        path: ["plate-solve"],
      })
      .refine((data) => !data.depth || data.object?.distance, {
        message: "An image with depth needs the object's distance too.",
        path: ["object", "distance"],
      })
      .refine((data) => !data.object?.others?.length || data.object.type, {
        message:
          "An image that lists other objects needs its object's type too, since the viewer labels it among them.",
        path: ["object", "type"],
      })
      .refine(
        (data) =>
          !data.object?.others?.some(
            (other) =>
              (other["trip-in-3d"] || other["trip-in-3d-with"]) &&
              !other.distance,
          ),
        {
          message:
            "An object with a trip in 3D needs its distance, since the trip is placed there.",
          path: ["object", "others"],
        },
      )
      .refine(
        ({ object }) =>
          (object?.others ?? []).every(
            ({ "trip-in-3d-with": shared }) =>
              !shared ||
              object?.others?.some(
                (other) => other.simbad === shared && other["trip-in-3d"],
              ),
          ),
        {
          message:
            "An object's trip-in-3d-with needs the simbad name of another object listed with trip-in-3d.",
          path: ["object", "others"],
        },
      )
      .refine((data) => !data.object?.others?.length || data.object.simbad, {
        message:
          "An image that lists other objects needs its object's simbad name too, or the viewer labels none of them.",
        path: ["object", "simbad"],
      }),
});

const recordings = defineCollection({
  loader: glob({ base: `${entries}/recordings`, pattern: "**/[^_]*.mdx" }),
  schema: z.object({
    ...entry,
    /**
     * The audio file in the entry's folder, such as `./creek.mp3`. The page
     * needs its spectrogram too, and `npm run recording` makes both from the
     * recorder's WAV. MP3 and M4A are the formats every browser plays.
     */
    audio: z.string().regex(/\.(mp3|m4a)$/, {
      message: "Give the recording as an .mp3 or .m4a file.",
    }),
    /** The day it was recorded. */
    recorded: z.coerce.date(),
    /** Where it was recorded, no more exactly than a state, such as `Oklahoma`. */
    place: z.string().optional(),
    /**
     * A few moments worth pointing out, each by where its sound is loudest, a
     * time in seconds and a frequency in hertz, and what is heard. The dev
     * server's "Moments" switch finds these.
     */
    moments: z
      .array(
        z.object({
          at: z.number().nonnegative(),
          frequency: z.number().min(LOWEST_HERTZ).max(HIGHEST_HERTZ),
          label: z.string(),
        }),
      )
      .default([])
      .transform((moments) => moments.toSorted((a, b) => a.at - b.at)),
    /**
     * Parts of the sound to turn down, such as the hum of a distant highway,
     * as patches of time and frequency. The dev server's "Damping" switch sets
     * these, and `npm run recording` applies them to the WAV. The page says
     * what was turned down, using `sound`.
     */
    damping: dampingSchema.optional(),
    /** The sky behind its landscape, for the light it was recorded in. Without one, the background is plain. */
    sky: z.enum(SKIES).optional(),
    /** How it was recorded, in the order to show it, such as `Microphones: A stereo pair`. */
    log: z.record(z.string(), z.string()).optional(),
  }),
});

/** The site's own text: the Lately passage on the home page. */
const site = defineCollection({
  loader: glob({ base: "./src/content/site", pattern: "[^_]*.{md,mdx}" }),
});

export const collections = { writing, images, recordings, site };
