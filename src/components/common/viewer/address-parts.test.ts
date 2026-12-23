import { describe, expect, it } from "vitest";
import { addressWith, isAddressOf, numberIn, valuesIn } from "./address-parts";

describe("isAddressOf", () => {
  const isRecording = isAddressOf("#recording");

  it.each(["#recording", "#recording?at=3"])("accepts %s", (hash) => {
    expect(isRecording(hash)).toBe(true);
  });

  it.each(["", "#recordings", "#photograph?at=3"])("rejects '%s'", (hash) => {
    expect(isRecording(hash)).toBe(false);
  });
});

describe("addressWith", () => {
  it("adds the values after a question mark", () => {
    expect(addressWith("#3d", ["ly=10", "labels"])).toBe("#3d?ly=10&labels");
  });

  it("is just the name without any", () => {
    expect(addressWith("#3d", [])).toBe("#3d");
  });
});

describe("valuesIn", () => {
  it("reads the values after the question mark", () => {
    expect(valuesIn("#3d?ly=10&labels").get("ly")).toBe("10");
    expect(valuesIn("#3d?ly=10&labels").has("labels")).toBe(true);
  });

  it("finds none in an address without them", () => {
    expect([...valuesIn("#3d")]).toEqual([]);
  });
});

describe("numberIn", () => {
  it.each([
    ["18.5", 18.5],
    ["0", 0],
    ["-40", -40],
  ])("reads %s", (text, number) => {
    expect(numberIn(text)).toBe(number);
  });

  it.each([null, "", " ", "wind", "Infinity"])("gives nothing for %j", (text) =>
    expect(numberIn(text)).toBeUndefined(),
  );
});
