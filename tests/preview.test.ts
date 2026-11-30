import { afterEach, describe, expect, it } from "vitest";
import { setSkeletonPreview } from "../src/preview.js";

afterEach(() => {
  document.documentElement.removeAttribute("data-sk-preview");
  document.documentElement.style.removeProperty("--sk-preview-opacity");
  document.body.replaceChildren();
});

describe("overlay preview", () => {
  it("only toggles the preview root, preserving content and loading attributes", () => {
    document.body.innerHTML = '<p data-sk="text" data-sk-loading="false">Real content</p>';
    const before = document.body.innerHTML;
    setSkeletonPreview(true, { opacity: 0.6 });
    expect(document.documentElement.dataset.skPreview).toBe("overlay");
    expect(document.documentElement.style.getPropertyValue("--sk-preview-opacity")).toBe("0.6");
    expect(document.body.innerHTML).toBe(before);
    setSkeletonPreview(false);
    expect(document.documentElement.hasAttribute("data-sk-preview")).toBe(false);
  });

  it("supports a scoped root and validates opacity before mutations", () => {
    const root = document.createElement("section");
    setSkeletonPreview(true, { root });
    expect(root.dataset.skPreview).toBe("overlay");
    expect(document.documentElement.hasAttribute("data-sk-preview")).toBe(false);
    for (const opacity of [-0.1, 1.1, NaN, Infinity]) {
      expect(() => setSkeletonPreview(true, { root, opacity })).toThrow(RangeError);
    }
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("");
  });
});
