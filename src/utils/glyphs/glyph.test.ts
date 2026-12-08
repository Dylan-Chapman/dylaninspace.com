import { describe, expect, it } from "vitest";
import { oneStrokePerLine } from "@/utils/svg-strokes";
import { drawForm, forms, glyphSvg, type Form } from "./glyph";

const formNames = Object.keys(forms) as Form[];

describe("glyphs", () => {
  it.each(formNames)("draws %s the same way from the same seed", (form) => {
    const first = drawForm(form, "first-light", { size: 112 });
    const again = drawForm(form, "first-light", { size: 112 });
    expect(again).toEqual(first);
    expect(first.body.length).toBeGreaterThan(0);
  });

  it.each(formNames)("draws %s differently from another seed", (form) => {
    const one = drawForm(form, "first-light", { size: 112 });
    const other = drawForm(form, "the-rosette-in-hydrogen", { size: 112 });
    expect(other.body).not.toBe(one.body);
  });

  it("never changes the drawing when the orbit is hidden", () => {
    const drawing = drawForm("rings", "first-light", { size: 384 });
    expect(glyphSvg(drawing, "first-light")).toContain(drawing.body);
    expect(glyphSvg(drawing, "first-light", { hideOrbit: true })).toContain(
      drawing.body,
    );
  });

  it("names the glyph for screen readers only when given a title", () => {
    const drawing = drawForm("rings", "first-light", { size: 112 });
    expect(glyphSvg(drawing, "first-light")).toContain('aria-hidden="true"');
    const titled = glyphSvg(drawing, "first-light", {
      title: "Rings & a moon",
    });
    expect(titled).toContain('role="img"');
    expect(titled).toContain("<title>Rings &#38; a moon</title>");
  });
});

// The smallest and largest widths a glyph is shown at: the favicon and the
// home page. A form draws more lines as it grows, and some draw extra parts.
const FAVICON = 16;
const HOME_PAGE = 384;

describe("how glyphs look", () => {
  it.each(formNames)(
    "draws %s at the favicon's size as in its snapshot",
    (form) => {
      const drawing = drawForm(form, "first-light", { size: FAVICON });
      expect(oneStrokePerLine(drawing.body)).toMatchSnapshot();
    },
  );

  it.each(formNames)(
    "draws %s at the home page's size as in its snapshot",
    (form) => {
      const drawing = drawForm(form, "first-light", { size: HOME_PAGE });
      expect(oneStrokePerLine(drawing.body)).toMatchSnapshot();
    },
  );

  it("draws the orbit as in its snapshot", () => {
    const drawing = drawForm("rings", "first-light", { size: FAVICON });
    expect(
      oneStrokePerLine(glyphSvg(drawing, "first-light")),
    ).toMatchSnapshot();
  });
});
