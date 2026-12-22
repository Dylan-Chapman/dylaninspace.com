import { describe, expect, it } from "vitest";
import { layoutOn } from "./fit-to-screen";

const unchanged = {
  inset: "",
  width: "",
  height: "",
  transform: "",
  transformOrigin: "",
};

describe("laying the viewer out on a zoomed-in page", () => {
  it("leaves the viewer's own layout alone on a page that isn't zoomed", () => {
    const screen = {
      scale: 1,
      offsetTop: 0,
      offsetLeft: 0,
      width: 390,
      height: 844,
    };
    expect(layoutOn(screen)).toEqual(unchanged);
    expect(layoutOn(null)).toEqual(unchanged);
  });

  it("lays the viewer out at the whole screen's size and shrinks it to the part of the page on screen", () => {
    // A phone's screen, zoomed in twice as far, scrolled to the right and down.
    const screen = {
      scale: 2,
      offsetTop: 300,
      offsetLeft: 120,
      width: 195,
      height: 422,
    };
    expect(layoutOn(screen)).toEqual({
      inset: "300px auto auto 120px",
      width: "390px",
      height: "844px",
      transform: "scale(0.5)",
      transformOrigin: "top left",
    });
  });
});
