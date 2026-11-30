// @vitest-environment node
import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import { SkeletonImage as ReactImage } from "../src/react.js";
import { SkeletonImage as VueImage } from "../src/vue.js";
import { setSkeletonPreview } from "../src/preview.js";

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
});
