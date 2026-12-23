import { describe, expect, it } from "vitest";
import { isViewerKey } from "./viewer-keys";

const press = ({ inControl = false, ...held } = {}) => ({
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  target: { closest: () => (inControl ? {} : null) } as unknown as Element,
  ...held,
});

describe("isViewerKey", () => {
  it("accepts a key pressed on its own", () => {
    expect(isViewerKey(press())).toBe(true);
  });

  it.each(["ctrlKey", "altKey", "metaKey"])(
    "leaves a key held with %s to the browser",
    (held) => {
      expect(isViewerKey({ ...press(), [held]: true })).toBe(false);
    },
  );

  it("leaves a key to the slider, dropdown or card that has focus", () => {
    expect(isViewerKey(press({ inControl: true }))).toBe(false);
  });
});
