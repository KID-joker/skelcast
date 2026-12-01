// @vitest-environment node
import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import { SkeletonImage as ReactImage, useSkeletonPreview as useReactPreview } from "../src/react.js";
import { SkeletonImage as VueImage, useSkeletonPreview as useVuePreview } from "../src/vue.js";
import { createSkeletonPreviewController, setSkeletonPreview } from "../src/preview.js";

describe("server rendering without browser globals", () => {
  it("renders matching initial image semantics in React and Vue", async () => {
    expect(typeof document).toBe("undefined");
    const react = renderReact(createElement(ReactImage, { src: "/a.png", alt: "Mountain landscape" }));
    const vue = await renderVue(createSSRApp({ render: () => h(VueImage, { src: "/a.png", alt: "Mountain landscape" }) }));
    for (const html of [react, vue]) {
      expect(html).toContain('data-sk-loading="true"');
      expect(html).toContain('data-sk-state="loading"');
      expect(html).toContain('src="/a.png"');
    }
    expect(() => setSkeletonPreview(true)).not.toThrow();
  });

  it("does not subscribe to navigation or read preview URLs during SSR", async () => {
    const options = { enabled: true,
      getSearch: (): string => { throw new Error("Browser navigation must not be read during SSR"); },
      subscribe: (): (() => void) => { throw new Error("SSR must not subscribe"); },
    };
    function ReactPreview() { useReactPreview(options); return createElement("p", null, "Content"); }
    expect(renderReact(createElement(ReactPreview))).toBe("<p>Content</p>");
    expect(await renderVue(createSSRApp({ setup() {
      useVuePreview(options);
      return () => h("p", "Content");
    } }))).toBe("<p>Content</p>");
    const controller = createSkeletonPreviewController(options);
    expect(() => { controller.sync(); controller.dispose(); }).not.toThrow();
  });
});
