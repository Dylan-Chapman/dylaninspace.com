import { describe, expect, it } from "vitest";
import {
  SIMBAD_HOSTS,
  simbadPageHref,
  VIZIER_HOSTS,
  vizierPageHref,
} from "./archive-hosts";

describe("links to SIMBAD and VizieR", () => {
  it("go to the first host in each list", () => {
    expect(simbadPageHref("M 101")).toBe(
      `${SIMBAD_HOSTS[0]}/simbad/sim-id?Ident=M%20101`,
    );
    expect(vizierPageHref("-source=VII/20/catalog&Sh2=275")).toBe(
      `${VIZIER_HOSTS[0]}/viz-bin/VizieR-5?-source=VII/20/catalog&Sh2=275`,
    );
  });

  it("go to a copy rather than the CDS's own servers while those are down", () => {
    expect(simbadPageHref("M 101")).toBe(
      "https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=M%20101",
    );
  });
});
