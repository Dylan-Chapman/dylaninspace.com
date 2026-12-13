import { describe, expect, it } from "vitest";
import {
  SIMBAD_HOSTS,
  simbadAroundHref,
  simbadPageHref,
  VIZIER_HOSTS,
  vizierPageHref,
} from "./archive-hosts";

describe("a link to what SIMBAD lists around a point", () => {
  it("gives the point in degrees, with the declination's sign", () => {
    expect(simbadAroundHref(211.084831, 53.684444, 30)).toBe(
      `${SIMBAD_HOSTS[0]}/simbad/sim-coo?Coord=211.08483%20%2B53.68444&Radius=30&Radius.unit=arcsec`,
    );
    expect(simbadAroundHref(83.8, -5.39, 30)).toContain(
      "Coord=83.80000%20-5.39000",
    );
  });
});

describe("links to SIMBAD and VizieR", () => {
  it("go to the first host in each list", () => {
    expect(simbadPageHref("M 101")).toBe(
      `${SIMBAD_HOSTS[0]}/simbad/sim-id?Ident=M%20101`,
    );
    expect(vizierPageHref("-source=VII/20/catalog&Sh2=275")).toBe(
      `${VIZIER_HOSTS[0]}/viz-bin/VizieR-5?-source=VII/20/catalog&Sh2=275`,
    );
  });
});
