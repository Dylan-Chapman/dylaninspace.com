import { describe, expect, it } from "vitest";
import type { View } from "./view";
import {
  addressForStar,
  depthAddressOf,
  isDepthAddress,
  labelsIn,
  photoAddressOf,
  sideAddressOf,
  viewerViewIn,
  viewIn,
  withLabels,
} from "./viewer-address";

// Near the Rosette Nebula, with one of its stars chosen.
const place = { lightYears: 3270, ra: 98.0123, dec: 4.9061 };
const star = { ra: 98.11234, dec: 4.71556 };

const every = { depth: true, side: true };
const none = { depth: false, side: false };

describe("which view an address opens", () => {
  it("opens the photograph at #photograph", () => {
    expect(viewerViewIn("#photograph", every)).toBe("photograph");
    expect(isDepthAddress("#photograph")).toBe(false);
  });

  it("opens the 3D view at #3d, with or without a view after it", () => {
    for (const hash of ["#3d", "#3d?ly=3270&ra=98.0123&dec=4.9061"]) {
      expect(viewerViewIn(hash, every)).toBe("3d");
      expect(isDepthAddress(hash)).toBe(true);
    }
  });

  it("opens the side view at #side, with or without labels", () => {
    expect(viewerViewIn("#side", every)).toBe("side");
    expect(viewerViewIn("#side?labels", every)).toBe("side");
  });

  it("leaves an address alone when the image doesn't have its view", () => {
    expect(viewerViewIn("#3d", none)).toBeUndefined();
    expect(viewerViewIn("#side", none)).toBeUndefined();
    expect(viewerViewIn("#photograph", none)).toBe("photograph");
  });

  it("leaves other addresses alone", () => {
    for (const hash of [
      "",
      "#",
      "#notes",
      "#3dx",
      "#photographs",
      "#3D",
      "#sides",
    ]) {
      expect(viewerViewIn(hash, every)).toBeUndefined();
    }
  });
});

describe("writing a 3D view as an address", () => {
  it("is plain #3d at Earth with no star chosen", () => {
    expect(depthAddressOf({})).toBe("#3d");
  });

  it("gives the place in light-years and degrees, then the star", () => {
    expect(depthAddressOf({ place, star })).toBe(
      "#3d?ly=3270&ra=98.0123&dec=4.9061&star=98.11234,4.71556",
    );
  });

  it("gives a star more precisely than the middle of the view", () => {
    const address = depthAddressOf({
      place: { lightYears: 10, ra: 1.234567, dec: -2.345678 },
      star: { ra: 1.234567, dec: -2.345678 },
    });
    expect(address).toBe(
      "#3d?ly=10&ra=1.2346&dec=-2.3457&star=1.23457,-2.34568",
    );
  });

  it("names a chosen object as the entry lists it", () => {
    expect(depthAddressOf({ place, object: "NGC 5474" })).toBe(
      "#3d?ly=3270&ra=98.0123&dec=4.9061&object=NGC%205474",
    );
  });

  it("names the object a trip to one object goes to, before the place", () => {
    expect(depthAddressOf({ to: "IC 410", place })).toBe(
      "#3d?to=IC%20410&ly=3270&ra=98.0123&dec=4.9061",
    );
  });

  it("reads back as the same view", () => {
    const views: View[] = [
      {},
      { place },
      { star },
      { place, star },
      { place, object: "NGC 5474" },
      { to: "IC 410" },
      { to: "IC 410", place, star },
    ];
    for (const view of views) {
      expect(viewIn(depthAddressOf(view))).toEqual(view);
    }
  });
});

describe("reading a 3D view from an address", () => {
  it("is at Earth when a place is missing any of its values", () => {
    expect(viewIn("#3d?ly=3270&ra=98.0123")).toEqual({});
    expect(viewIn("#3d?ra=98.0123&dec=4.9061&star=98.11234,4.71556")).toEqual({
      star,
    });
  });

  it("ignores values that aren't numbers", () => {
    expect(viewIn("#3d?ly=far&ra=98&dec=4")).toEqual({});
    expect(viewIn("#3d?star=bright,4.7")).toEqual({});
    expect(viewIn("#3d?star=98.1")).toEqual({});
    expect(viewIn("#3d?star=98.1,4.7,1")).toEqual({});
  });

  it("ignores values it doesn't know", () => {
    expect(viewIn("#3d?zoom=2&ly=3270&ra=98.0123&dec=4.9061")).toEqual({
      place,
    });
  });

  it("finds no view in an address that isn't the 3D view's", () => {
    expect(viewIn("#photograph")).toEqual({});
    expect(viewIn("#3dx?ly=3270&ra=98.0123&dec=4.9061")).toEqual({});
  });

  it("ignores values left empty", () => {
    expect(viewIn("#3d?ly=&ra=&dec=")).toEqual({});
    expect(viewIn("#3d?ly=3270&ra=98.0123&dec=")).toEqual({});
    expect(viewIn("#3d?ly= &ra=98.0123&dec=4.9061")).toEqual({});
    expect(viewIn("#3d?star=")).toEqual({});
    expect(viewIn("#3d?star=,")).toEqual({});
    expect(viewIn("#3d?star=98.11234,")).toEqual({});
    expect(viewIn("#3d?star=,4.71556")).toEqual({});
    expect(viewIn("#3d?ly=&ra=&dec=&star=98.11234,4.71556")).toEqual({ star });
    expect(viewIn("#3d?object=")).toEqual({});
  });

  it("reads an object's name with its space written either way", () => {
    expect(viewIn("#3d?object=NGC%205474")).toEqual({ object: "NGC 5474" });
    expect(viewIn("#3d?object=NGC+5474")).toEqual({ object: "NGC 5474" });
  });
});

describe("the trip in from the ground", () => {
  it("opens on the ground at #3d?sky", () => {
    expect(viewIn("#3d?sky")).toEqual({ sky: 0 });
    expect(depthAddressOf({ sky: 0 })).toBe("#3d?sky");
  });

  it("says how far through the trip the reader is", () => {
    expect(depthAddressOf({ sky: 0.4 })).toBe("#3d?sky=0.4");
    expect(viewIn("#3d?sky=0.4")).toEqual({ sky: 0.4 });
  });

  it("keeps the trip between the ground and Earth", () => {
    expect(viewIn("#3d?sky=3")).toEqual({ sky: 1 });
    expect(viewIn("#3d?sky=-1")).toEqual({ sky: 0 });
    expect(viewIn("#3d?sky=far")).toEqual({});
  });

  it("goes to a place rather than the trip when an address gives both", () => {
    expect(viewIn("#3d?sky&ly=3270&ra=98.0123&dec=4.9061")).toEqual({ place });
  });
});

describe("an object chosen on the photograph", () => {
  it("is named in the photograph's address", () => {
    expect(photoAddressOf({})).toBe("#photograph");
    expect(photoAddressOf({ object: "NGC 5474" })).toBe(
      "#photograph?object=NGC%205474",
    );
  });

  it("reads back from the photograph's address, which opens the viewer", () => {
    expect(viewIn("#photograph?object=NGC%205474")).toEqual({
      object: "NGC 5474",
    });
    expect(viewerViewIn("#photograph?object=NGC%205474", none)).toBe(
      "photograph",
    );
  });

  it("takes no place from the photograph's address", () => {
    expect(viewIn("#photograph?ly=3270&ra=98.0123&dec=4.9061")).toEqual({});
  });
});

describe("labeling the objects", () => {
  it("adds labels to the end of either view's address", () => {
    expect(withLabels("#photograph", true)).toBe("#photograph?labels");
    expect(withLabels("#3d?ly=3270&ra=98.0123&dec=4.9061", true)).toBe(
      "#3d?ly=3270&ra=98.0123&dec=4.9061&labels",
    );
    expect(withLabels("#3d", false)).toBe("#3d");
  });

  it("takes labels off an address that has them, and never adds them twice", () => {
    expect(withLabels("#photograph?labels", false)).toBe("#photograph");
    expect(withLabels("#3d?labels&ly=3270", false)).toBe("#3d?ly=3270");
    expect(withLabels("#3d?sky&labels", true)).toBe("#3d?sky&labels");
  });

  it("reads labels from either view's address", () => {
    expect(labelsIn("#photograph?labels")).toBe(true);
    expect(labelsIn("#photograph?object=NGC%205474&labels")).toBe(true);
    expect(labelsIn("#3d?labels")).toBe(true);
    expect(labelsIn("#side?labels")).toBe(true);
    expect(labelsIn("#3d?ly=3270&ra=98.0123&dec=4.9061")).toBe(false);
    expect(labelsIn("#photograph")).toBe(false);
  });

  it("leaves the rest of the view as it is", () => {
    expect(viewIn("#3d?ly=3270&ra=98.0123&dec=4.9061&labels")).toEqual({
      place,
    });
    expect(viewIn("#photograph?labels")).toEqual({});
  });

  it("reads no labels from an address that isn't the viewer's", () => {
    expect(labelsIn("#notes?labels")).toBe(false);
  });
});

describe("a star chosen on the photograph", () => {
  it("is given by its right ascension and declination", () => {
    expect(photoAddressOf({ star })).toBe("#photograph?star=98.11234,4.71556");
    expect(viewIn("#photograph?star=98.11234,4.71556")).toEqual({ star });
  });
});

describe("a group that a link shows", () => {
  const companions = { objects: ["NGC 5474", "NGC 5477"] };

  it("repeats show for each object in it", () => {
    expect(photoAddressOf({ group: companions })).toBe(
      "#photograph?show=NGC%205474&show=NGC%205477",
    );
  });

  it("names the galaxies behind as one", () => {
    expect(photoAddressOf({ group: { behind: true } })).toBe(
      "#photograph?show=behind",
    );
  });

  it("gives its stars as they're chosen", () => {
    const stars = [star, { ra: 98.04071, dec: 4.86222 }];
    expect(photoAddressOf({ group: { stars } })).toBe(
      "#photograph?show=98.11234,4.71556&show=98.04071,4.86222",
    );
  });

  it("keeps what's chosen apart from the group", () => {
    const address = photoAddressOf({ group: companions, object: "NGC 5474" });
    expect(address).toBe(
      "#photograph?show=NGC%205474&show=NGC%205477&object=NGC%205474",
    );
    expect(viewIn(address)).toEqual({ group: companions, object: "NGC 5474" });
  });

  it("stays in the 3D view's address", () => {
    const address = depthAddressOf({ place, group: { behind: true } });
    expect(address).toBe("#3d?ly=3270&ra=98.0123&dec=4.9061&show=behind");
    expect(viewIn(address)).toEqual({ place, group: { behind: true } });
  });

  it("reads back as the same group", () => {
    const groups = [
      companions,
      { behind: true },
      { stars: [star] },
      { behind: true, objects: ["NGC 5474"], stars: [star] },
    ];
    for (const group of groups) {
      expect(viewIn(photoAddressOf({ group }))).toEqual({ group });
      expect(viewIn(depthAddressOf({ group }))).toEqual({ group });
    }
  });

  it("ignores show left empty", () => {
    expect(viewIn("#photograph?show=&show= ")).toEqual({});
  });

  it("stays when the objects are labeled, so it comes back when the labels go", () => {
    expect(
      withLabels("#photograph?show=NGC%205474&show=NGC%205477", true),
    ).toBe("#photograph?show=NGC%205474&show=NGC%205477&labels");
    expect(withLabels("#3d?show=behind&object=NGC%205474&labels", false)).toBe(
      "#3d?show=behind&object=NGC%205474",
    );
  });
});

describe("the address for another star", () => {
  const companion = { ra: 98.2, dec: 4.8 };

  it("keeps the reader where they are in the 3D view", () => {
    expect(
      viewIn(addressForStar("3d", { to: "IC 410", place, star }, companion)),
    ).toEqual({ to: "IC 410", place, star: companion });
  });

  it("chooses the star instead of an object", () => {
    expect(
      viewIn(addressForStar("photograph", { object: "NGC 5474" }, companion)),
    ).toEqual({ star: companion });
  });
});

describe("the side view's address", () => {
  it("is plain #side when nothing is shown or chosen", () => {
    expect(sideAddressOf({})).toBe("#side");
  });

  it("keeps what the photograph showed and chose", () => {
    const view: View = { group: { objects: ["NGC 5477"] }, star };
    expect(sideAddressOf(view)).toBe(
      "#side?show=NGC%205477&star=98.11234,4.71556",
    );
    expect(viewIn(sideAddressOf(view))).toEqual(view);
  });

  it("takes no place from the side view's address", () => {
    expect(
      viewIn("#side?ly=3270&ra=98.0123&dec=4.9061&object=M%20101"),
    ).toEqual({ object: "M 101" });
  });
});

describe("the address of what's worth finding", () => {
  it("opens the list, or one of them by its star", () => {
    for (const view of [{ worthFinding: true }, { worthFinding: true, star }])
      expect(viewIn(photoAddressOf(view))).toEqual(view);
    expect(photoAddressOf({ worthFinding: true })).toBe(
      "#photograph?worth-finding",
    );
  });
});
