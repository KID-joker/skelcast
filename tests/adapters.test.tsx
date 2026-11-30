import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SkeletonImage as ReactImage } from "../src/react.js";
import { SkeletonImage as VueImage } from "../src/vue.js";

afterEach(cleanup);

function readyImage(image: HTMLImageElement) {
  Object.defineProperty(image, "naturalWidth", { configurable: true, value: 100 });
  image.decode = vi.fn().mockResolvedValue(undefined);
}

describe("framework image adapters", () => {
  it("keeps React images mounted while loading, then resets when the resource changes", async () => {
    const view = render(<StrictMode><ReactImage src="/a.png" alt="Mountain landscape" moduleLoading /></StrictMode>);
    const wrapper = view.container.firstElementChild!;
    const image = wrapper.querySelector("img")!;
    expect(image.getAttribute("src")).toBe("/a.png");
    expect(wrapper.getAttribute("data-sk-loading")).toBe("true");
    readyImage(image);
    await act(async () => { fireEvent.load(image); });
    await waitFor(() => expect(wrapper.getAttribute("data-sk-state")).toBe("ready"));
    // Module loading still owns the region even after the image is decoded.
    expect(wrapper.getAttribute("data-sk-loading")).toBe("true");
    view.rerender(<StrictMode><ReactImage src="/a.png" alt="Mountain landscape" /></StrictMode>);
    expect(wrapper.getAttribute("data-sk-loading")).toBe("false");
    view.rerender(<StrictMode><ReactImage src="/b.png" alt="Coastline" /></StrictMode>);
    expect(wrapper.getAttribute("data-sk-loading")).toBe("true");
    expect(wrapper.querySelector("img")).not.toBe(image);
    fireEvent.error(wrapper.querySelector("img")!);
    expect(wrapper.getAttribute("data-sk-fallback")).toBe("true");
    expect(wrapper.getAttribute("data-sk-loading")).toBe("false");
  });

  it("omits empty React src attributes and preserves decorative image semantics", () => {
    const view = render(<ReactImage src=" " alt="" />);
    expect(view.container.querySelector("img")!.hasAttribute("src")).toBe(false);
    expect(view.container.firstElementChild!.getAttribute("data-sk-fallback")).toBe("true");
    expect(view.container.firstElementChild!.hasAttribute("role")).toBe(false);
  });

  it("gives Vue the same loading, decode, resource-change and fallback behavior", async () => {
    const props = reactive({ src: "/a.png", alt: "Mountain landscape", moduleLoading: true });
    const container = document.createElement("div");
    document.body.append(container);
    const app = createApp({ render: () => h(VueImage, { ...props, class: "cover" }) });
    try {
      app.mount(container);
      await nextTick();
      const wrapper = container.firstElementChild!;
      expect(wrapper.classList.contains("cover")).toBe(true);
      const image = wrapper.querySelector("img")!;
      readyImage(image);
      image.dispatchEvent(new Event("load"));
      await Promise.resolve();
      await nextTick();
      expect(wrapper.getAttribute("data-sk-state")).toBe("ready");
      expect(wrapper.getAttribute("data-sk-loading")).toBe("true");
      props.moduleLoading = false;
      await nextTick();
      expect(wrapper.getAttribute("data-sk-loading")).toBe("false");
      props.src = "/b.png";
      await nextTick();
      expect(wrapper.querySelector("img")).not.toBe(image);
      expect(wrapper.getAttribute("data-sk-loading")).toBe("true");
      wrapper.querySelector("img")!.dispatchEvent(new Event("error"));
      await nextTick();
      expect(wrapper.getAttribute("data-sk-fallback")).toBe("true");
      props.src = "";
      await nextTick();
      expect(wrapper.querySelector("img")!.hasAttribute("src")).toBe(false);
      expect(wrapper.getAttribute("data-sk-state")).toBe("empty");
    } finally {
      app.unmount();
      container.remove();
    }
  });
});
