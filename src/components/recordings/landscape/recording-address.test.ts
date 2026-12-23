import { describe, expect, it } from "vitest";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { VIEWS } from "./camera";
import { ALL_FREQUENCIES } from "./frequency-range";
import {
  isRecordingAddress,
  listeningIn,
  recordingAddress,
} from "./recording-address";

const asOpened = { frequencies: ALL_FREQUENCIES, angles: VIEWS.front };

describe("a recording's address", () => {
  it("has no values for how the page opens", () => {
    expect(recordingAddress(asOpened)).toBe("#recording");
    expect(listeningIn("")).toEqual(asOpened);
  });

  it("gives the frequencies in hertz, and only the ends that moved", () => {
    const frequencies = { low: heightOfFrequency(1200), high: 1 };
    expect(recordingAddress({ ...asOpened, frequencies })).toBe(
      "#recording?low=1200",
    );
  });

  it("names a view, or gives the degrees of one turned by hand", () => {
    expect(recordingAddress({ ...asOpened, angles: VIEWS.side })).toBe(
      "#recording?from=side",
    );
    const angles = { turn: (400 * Math.PI) / 180, tilt: (25 * Math.PI) / 180 };
    expect(recordingAddress({ ...asOpened, angles })).toBe(
      "#recording?turn=40&tilt=25",
    );
  });

  it.each([
    "#recording?low=1200&high=5000&from=side&at=18.5",
    "#recording?high=900",
    "#recording?at=0",
    "#recording?turn=-40&tilt=25",
  ])("reads back %s as it was written", (address) => {
    expect(recordingAddress(listeningIn(address))).toBe(address);
  });

  it("gives back the named view itself, so its button can be marked", () => {
    expect(listeningIn("#recording?from=side").angles).toBe(VIEWS.side);
  });

  it.each([
    "#recording",
    "#recording?low=&at=",
    "#recording?low=wind&from=above",
    "#recording?turn=20",
    "#photograph?low=1200",
  ])("ignores what it can't read in %s", (address) => {
    expect(listeningIn(address)).toEqual(asOpened);
  });

  it("keeps the ends of a backward range in order", () => {
    const { low, high } = listeningIn(
      "#recording?low=5000&high=1200",
    ).frequencies;
    expect(low).toBeLessThan(high);
  });

  it("is told apart from other addresses on the page", () => {
    expect(isRecordingAddress("#recording?at=3")).toBe(true);
    expect(isRecordingAddress("#recordings")).toBe(false);
  });
});
