import { expect, it } from "vitest";
import {
  recordingLinkAddress,
  type RecordingLinkProps,
} from "./recording-link";

const recording = { seconds: 60 };

it("goes to the frequencies, view and time it's given", () => {
  expect(
    recordingLinkAddress({ low: 1200, from: "side", at: 18.5 }, recording),
  ).toBe("#recording?low=1200&from=side&at=18.5");
});

it.each<[string, RecordingLinkProps, string]>([
  ["a time past the end", { at: 75 }, "60 s long"],
  ["a frequency the landscape doesn't show", { low: 20 }, "50 to 16000 Hz"],
  ["a backward range", { low: 5000, high: 1200 }, "under its high one"],
  ["an unknown view", { from: "below" as "side" }, "isn't a view"],
  ["nothing at all", {}, "needs something"],
])("stops the build for %s", (_, props, message) => {
  expect(() => recordingLinkAddress(props, recording)).toThrow(message);
});

it("stops the build outside a recording's text", () => {
  expect(() => recordingLinkAddress({ at: 3 }, undefined)).toThrow(
    "only in a recording's text",
  );
});
