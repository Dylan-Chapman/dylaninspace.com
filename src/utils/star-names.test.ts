import { describe, expect, it } from "vitest";
import { isSayable } from "./star-names";

describe("a name people can say", () => {
  it.each([
    "HD 46612",
    "HD 259171",
    "BD+05 1294",
    "LS VI +04 12",
    "ALS 15339",
    "GGA 399",
    "AS 130",
    "C* 536",
    "12 Mon",
    "V578 Mon",
    "CT Mon",
    "NGC 2244 173",
    "NGC 2244 PS 129",
    "Rosette HH1",
    "HD 259298A",
    "TOI-4718",
    "2E 1672",
  ])("is a name people can say, such as %s", (name) => {
    expect(isSayable(name)).toBe(true);
  });

  it.each([
    "2MASS J06342465+0449296",
    "GES J06314589+0444117",
    "ZTF J063046.71+045921.6",
    "CXOU J063155.2+045635",
    "WISE J063202.20+045835.6",
    "LAMOST J063040.98+052654.1",
    "ATO J098.5823+05.2595",
    "LSPM J0628+0540",
    "IRAS 06314+0533",
    "MIRES G206.5576-02.6491",
  ])("isn't a name built from a star's position, %s", (name) => {
    expect(isSayable(name)).toBe(false);
  });

  it.each([
    "Gaia DR3 3131777319158582272",
    "Gaia DR2 3131281336338484864",
    "TYC 141-897-1",
    "GSC 00154-00628",
    "GSC2.3 N82Y008069",
    "UCAC4 473-020351",
    "G 108-11",
  ])("isn't a survey number, %s", (name) => {
    expect(isSayable(name)).toBe(false);
  });

  it.each([
    "[BNM2013] 66.04 394",
    "[MSP2019] NGC2244 751",
    "[BMR2007] J097.9732+04.9440",
    "[SSF2013] I6",
  ])("isn't a number from one paper's own list, %s", (name) => {
    expect(isSayable(name)).toBe(false);
  });
});
