import { StrictMode } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSkeletonPreview as useReactPreview } from "../src/react.js";
import { useSkeletonPreview as useVuePreview } from "../src/vue.js";
import type { SkeletonPreviewControllerOptions } from "../src/preview.js";

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

function ReactPreview({ options }: { options: SkeletonPreviewControllerOptions }) {
  useReactPreview(options);
  return <p>Ready content</p>;
}

describe("preview lifecycle adapters", () => {
  it("keeps both adapters inert in production even with enabled: true", () => {
    vi.stubEnv("PROD", true);
    const root = document.createElement("section");
    const getSearch = vi.fn(() => "?sk-preview=1");
    const subscribe = vi.fn(() => vi.fn());
    const options = { enabled: true, root, getSearch, subscribe };
    const react = render(<ReactPreview options={options} />);
    const vue = createApp({ setup() {
      useVuePreview(options);
      return () => h("p", "Ready content");
    } });
    try {
      vue.mount(document.createElement("div"));
      expect(root.hasAttribute("data-sk-preview")).toBe(false);
      expect(getSearch).not.toHaveBeenCalled();
      expect(subscribe).not.toHaveBeenCalled();
    } finally {
      react.unmount();
      vue.unmount();
    }
  });

  it("handles React StrictMode, router callbacks, disabling and unmount without retaining ownership", () => {
    const root = document.createElement("section");
    root.style.setProperty("--sk-preview-opacity", "0.2");
    let search = "?sk-preview=0.4";
    const listeners = new Set<() => void>();
    const subscribe = (sync: () => void) => { listeners.add(sync); return () => { listeners.delete(sync); }; };
    const options = { enabled: true, root, getSearch: () => search, subscribe };
    const view = render(<StrictMode><ReactPreview options={options} /></StrictMode>);
    expect(listeners.size).toBe(1);
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.4");
    search = "";
    act(() => { listeners.forEach((sync) => { sync(); }); });
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
    search = "?sk-preview=0.8";
    act(() => { listeners.forEach((sync) => { sync(); }); });
    expect(root.dataset.skPreview).toBe("overlay");
    view.rerender(<StrictMode><ReactPreview options={{ ...options, enabled: false }} /></StrictMode>);
    expect(listeners.size).toBe(0);
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.2");
    view.rerender(<StrictMode><ReactPreview options={options} /></StrictMode>);
    expect(listeners.size).toBe(1);
    view.unmount();
    expect(listeners.size).toBe(0);
    expect(root.hasAttribute("data-sk-preview")).toBe(false);
    expect(root.style.getPropertyValue("--sk-preview-opacity")).toBe("0.2");
  });

  it("moves React ownership when the explicit root changes", () => {
    const first = document.createElement("section");
    const second = document.createElement("section");
    const getSearch = () => "?sk-preview=0.6";
    const view = render(<ReactPreview options={{ enabled: true, root: first, getSearch }} />);
    view.rerender(<ReactPreview options={{ enabled: true, root: second, getSearch }} />);
    expect(first.hasAttribute("data-sk-preview")).toBe(false);
    expect(second.dataset.skPreview).toBe("overlay");
    view.unmount();
    expect(second.hasAttribute("data-sk-preview")).toBe(false);
  });

  it("gives Vue reactive configuration, navigation synchronization and unmount cleanup", async () => {
    const first = document.createElement("section");
    const second = document.createElement("section");
    const config = reactive({ enabled: true, root: first });
    let search = "?sk-preview=0.5";
    let notify!: () => void;
    const unsubscribe = vi.fn();
    const host = document.createElement("div");
    const app = createApp({ setup() {
      useVuePreview(() => ({ ...config, getSearch: () => search,
        subscribe: (sync) => { notify = sync; return unsubscribe; } }));
      return () => h("p", "Ready content");
    } });
    try {
      app.mount(host);
      expect(first.dataset.skPreview).toBe("overlay");
      search = "";
      notify();
      expect(first.hasAttribute("data-sk-preview")).toBe(false);
      search = "?sk-preview=0.7";
      config.root = second;
      await nextTick();
      expect(first.style.getPropertyValue("--sk-preview-opacity")).toBe("");
      expect(second.style.getPropertyValue("--sk-preview-opacity")).toBe("0.7");
      config.enabled = false;
      await nextTick();
      expect(second.hasAttribute("data-sk-preview")).toBe(false);
      config.enabled = true;
      await nextTick();
      expect(second.dataset.skPreview).toBe("overlay");
    } finally {
      app.unmount();
    }
    expect(second.hasAttribute("data-sk-preview")).toBe(false);
    expect(unsubscribe).toHaveBeenCalledTimes(3);
  });
});
