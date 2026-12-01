import { afterEach, describe, expect, it, vi } from "vitest";
import { createSkeletonPreviewController, setSkeletonPreview, type SkeletonPreviewController } from "../src/preview.js";

const controllers: SkeletonPreviewController[] = [];
const originalUrl = window.location.href;

afterEach(() => {
  controllers.splice(0).forEach((controller) => { controller.dispose(); });
  vi.unstubAllEnvs();
  document.documentElement.removeAttribute("data-sk-preview");
  document.documentElement.style.removeProperty("--sk-preview-opacity");
  document.body.replaceChildren();
  window.history.replaceState(null, "", originalUrl);
});

describe("preview environment restrictions", () => {
  it.each([
    { dev: false, prod: true, node: "development" },
    { dev: true, prod: false, node: "production" },
    { dev: false, prod: false, node: undefined },
    { dev: false, prod: false, node: "test" },
  ])("ignores enabled: true in a production or unknown environment: %j", ({ dev, prod, node }) => {
    vi.stubEnv("DEV", dev);
    vi.stubEnv("PROD", prod);
    vi.stubEnv("NODE_ENV", node);
    const root = document.documentElement;
    const before = root.outerHTML;
    const getSearch = vi.fn(() => "?sk-preview=1");
    const subscribe = vi.fn(() => vi.fn());
    const listen = vi.spyOn(window, "addEventListener");
    const controller = createSkeletonPreviewController({ enabled: true, getSearch, subscribe });
    controller.sync();
    controller.dispose();
    setSkeletonPreview(true, { opacity: 1 });
    expect(root.outerHTML).toBe(before);
    expect(getSearch).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
  });

  it("falls back to explicit NODE_ENV development", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("PROD", false);
    vi.stubEnv("NODE_ENV", "development");
    setSkeletonPreview(true);
    expect(document.documentElement.dataset.skPreview).toBe("overlay");
  });

  it.each(["https://example.com", "http://192.168.1.10", "http://localhost.example.com",
    "http://127.0.0.1.example.com", "file:///preview.html", "about:blank"])(
    "rejects a root whose own document is not a local HTTP page: %s", (url) => {
      const frame = document.createElement("iframe");
      frame.src = url;
      document.body.append(frame);
      const root = frame.contentDocument!.createElement("section");
      const getSearch = vi.fn(() => "?sk-preview=1");
      const subscribe = vi.fn(() => vi.fn());
      const controller = createSkeletonPreviewController({ enabled: true, root, getSearch, subscribe });
      controller.sync();
      controller.dispose();
      setSkeletonPreview(true, { root, opacity: 1 });
      expect(root.outerHTML).toBe("<section></section>");
      expect(getSearch).not.toHaveBeenCalled();
      expect(subscribe).not.toHaveBeenCalled();
    },
  );

  it.each(["http://localhost:5173", "https://127.0.0.1", "http://127.0.0.2", "http://[::1]:5173"])(
    "allows preview on a development loopback page: %s", (url) => {
      const frame = document.createElement("iframe");
      frame.src = url;
      document.body.append(frame);
      const root = frame.contentDocument!.createElement("section");
      const controller = createSkeletonPreviewController({ enabled: true, root, getSearch: () => "?sk-preview=0.6" });
      controllers.push(controller);
      expect(root.dataset.skPreview).toBe("overlay");
      expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.6");
      controller.dispose();
      setSkeletonPreview(true, { root, opacity: 0.3 });
      expect(root.dataset.skPreview).toBe("overlay");
      expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.3");
    },
  );

  it("rejects detached documents without a browser location", () => {
    const root = document.implementation.createHTMLDocument().documentElement;
    setSkeletonPreview(true, { root });
    const controller = createSkeletonPreviewController({ enabled: true, root, getSearch: () => "?sk-preview=1" });
    controller.sync();
    controller.dispose();
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
  });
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
