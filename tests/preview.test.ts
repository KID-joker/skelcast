import { afterEach, describe, expect, it, vi } from "vitest";
import { createSkeletonPreviewController, setSkeletonPreview, type SkeletonPreviewController } from "../src/preview.js";

const controllers: SkeletonPreviewController[] = [];
const originalUrl = window.location.href;

afterEach(() => {
  controllers.splice(0).forEach((controller) => { controller.dispose(); });
  document.documentElement.removeAttribute("data-sk-preview");
  document.documentElement.style.removeProperty("--sk-preview-opacity");
  document.body.replaceChildren();
  window.history.replaceState(null, "", originalUrl);
});

describe("preview navigation controller", () => {
  it("synchronizes router push navigation without patching history or changing content", () => {
    const root = document.createElement("section");
    root.innerHTML = '<p data-sk="text" data-sk-loading="true"></p><p data-sk="text">Content</p>';
    const markup = root.innerHTML;
    let search = "?sk-preview=0.3";
    let notify!: () => void;
    const unsubscribe = vi.fn();
    const pushState = window.history.pushState;
    const controller = createSkeletonPreviewController({ enabled: true, root, getSearch: () => search,
      subscribe: (sync) => { notify = sync; return unsubscribe; } });
    controllers.push(controller);
    expect(root.dataset.skPreview).toBe("overlay");
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.3");
    search = "?sk-preview=1";
    notify();
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("1");
    search = "";
    notify();
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("");
    expect(root.innerHTML).toBe(markup);
    expect(window.history.pushState).toBe(pushState);
    controller.dispose();
    controller.dispose();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    search = "?sk-preview=0.8";
    notify();
    controller.sync();
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
  });

  it("handles native back/forward and hash navigation using the root document", () => {
    window.history.replaceState(null, "", "?sk-preview=0.2");
    const controller = createSkeletonPreviewController({ enabled: true });
    controllers.push(controller);
    const root = document.documentElement;
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.2");
    window.history.pushState(null, "", "?sk-preview=0.7");
    // pushState has no browser navigation event; routers must notify or call sync.
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.2");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.7");
    window.history.replaceState(null, "", "?sk-preview=0#/example");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(root.dataset.skPreview).toBe("overlay");
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0");
    controller.dispose();
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
  });

  it.each(["", "?sk-preview", "?sk-preview=", "?sk-preview=%20", "?sk-preview=true", "?sk-preview=NaN",
    "?sk-preview=Infinity", "?sk-preview=-0.1", "?sk-preview=1.1"])("disables invalid or absent opacity: %s", (search) => {
    const root = document.createElement("section");
    root.style.setProperty("--sk-preview-opacity", "0.25", "important");
    const priority = root.style.getPropertyPriority("--sk-preview-opacity");
    let current = "?sk-preview=0.9";
    const controller = createSkeletonPreviewController({ enabled: true, root, getSearch: () => current });
    controllers.push(controller);
    current = search;
    controller.sync();
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.25");
    expect(root.style.getPropertyPriority("--sk-preview-opacity")).toBe(priority);
  });

  it("supports custom parameters and restores the complete owned attributes on disposal", () => {
    const root = document.createElement("section");
    root.setAttribute("data-sk-preview", "previous-mode");
    root.style.setProperty("--sk-preview-opacity", "0.15", "important");
    const priority = root.style.getPropertyPriority("--sk-preview-opacity");
    root.style.setProperty("color", "red");
    const controller = createSkeletonPreviewController({ enabled: true, root, parameter: "preview-opacity",
      getSearch: () => "?preview-opacity=0.6" });
    controllers.push(controller);
    expect(root.dataset.skPreview).toBe("overlay");
    controller.dispose();
    expect(root.dataset.skPreview).toBe("previous-mode");
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.15");
    expect(root.style.getPropertyPriority("--sk-preview-opacity")).toBe(priority);
    expect(root.style.color).toBe("red");
  });

  it("enforces one controller per root while allowing independent scopes and remounts", () => {
    const first = document.createElement("section");
    const second = document.createElement("section");
    const controller = createSkeletonPreviewController({ enabled: true, root: first, getSearch: () => "?sk-preview=0.4" });
    controllers.push(controller);
    expect(() => createSkeletonPreviewController({ enabled: true, root: first })).toThrow("already owns");
    controllers.push(createSkeletonPreviewController({ enabled: true, root: second, getSearch: () => "?sk-preview=0.8" }));
    expect(first.style.getPropertyValue("--sk-preview-opacity")).toBe("0.4");
    expect(second.style.getPropertyValue("--sk-preview-opacity")).toBe("0.8");
    controller.dispose();
    controllers.push(createSkeletonPreviewController({ enabled: true, root: first }));
  });

  it("performs no reads, subscriptions or mutations when disabled", () => {
    const root = document.createElement("section");
    root.dataset.skPreview = "existing";
    const getSearch = vi.fn(() => "?sk-preview=1");
    const subscribe = vi.fn(() => vi.fn());
    const controller = createSkeletonPreviewController({ enabled: false, root, getSearch, subscribe });
    controller.sync();
    controller.dispose();
    expect(getSearch).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
    expect(root.dataset.skPreview).toBe("existing");
  });

  it("releases subscriptions and ownership if initial synchronization fails", () => {
    const root = document.createElement("section");
    root.dataset.skPreview = "original";
    const unsubscribe = vi.fn();
    expect(() => createSkeletonPreviewController({ enabled: true, root,
      getSearch: () => { throw new Error("Navigation unavailable"); }, subscribe: () => unsubscribe,
    })).toThrow("Navigation unavailable");
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(root.dataset.skPreview).toBe("original");
    controllers.push(createSkeletonPreviewController({ enabled: true, root }));
    expect(() => createSkeletonPreviewController({ enabled: true, root: document.createElement("div"), parameter: " " })).toThrow(TypeError);
  });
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
