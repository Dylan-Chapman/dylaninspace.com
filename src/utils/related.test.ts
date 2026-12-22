import { describe, expect, it } from "vitest";
import { relatedTo } from "@/utils/related";

const essay = {
  address: "writing/on-dusk",
  related: ["photography/the-rosette-nebula"],
};
const rosette = { address: "photography/the-rosette-nebula", related: [] };
const barn = { address: "photography/the-barn", related: [] };
const all = [essay, barn, rosette];

describe("relatedTo", () => {
  it("links both entries when only one names the other", () => {
    expect(relatedTo(essay, all)).toEqual([rosette]);
    expect(relatedTo(rosette, all)).toEqual([essay]);
    expect(relatedTo(barn, all)).toEqual([]);
  });

  it("lists an entry once when each names the other", () => {
    const both = { ...rosette, related: [essay.address] };
    expect(relatedTo(essay, [essay, both])).toEqual([both]);
  });

  it("keeps the order of the list, not the order they're named in", () => {
    const names = { ...essay, related: [rosette.address, barn.address] };
    expect(relatedTo(names, all)).toEqual([barn, rosette]);
  });

  it("refuses an address that no entry has", () => {
    const misspelled = { ...essay, related: ["photography/the-rosete"] };
    expect(() => relatedTo(misspelled, all)).toThrow("photography/the-rosete");
  });
});
