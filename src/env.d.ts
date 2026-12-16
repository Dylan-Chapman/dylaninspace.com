/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The SIMBAD names of the objects an image's photograph labels, set while its text is drawn. */
    labeledInPhotograph?: string[];
  }
}
