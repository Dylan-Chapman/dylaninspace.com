/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** What an image's photograph can show, set while its text is drawn, so each <PhotographLink> can check what it names. */
    inPhotograph?: import("@/components/images/photograph-link").InPhotograph;
    /** What a recording can play, set while its text is drawn, so each <RecordingLink> can check what it asks for. */
    inRecording?: import("@/components/recordings/landscape/recording-link").InRecording;
  }
}
