import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";
import { build } from "vite";

test("the packaged production preview stays inert on localhost with enabled: true", async ({ page }) => {
  // Exercise the published JavaScript entry through a real production build.
  const result = await build({
    configFile: false,
    mode: "production",
    logLevel: "silent",
    build: {
      write: false,
      lib: { entry: fileURLToPath(new URL("../../dist/preview.js", import.meta.url)), formats: ["es"] },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const chunk = outputs.flatMap((output) => "output" in output ? output.output : [])
    .find((output) => output.type === "chunk" && output.isEntry);
  if (!chunk || chunk.type !== "chunk") throw new Error("Missing production preview entry");
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(chunk.code).toString("base64")}`;

  await page.route("http://localhost/skelcast-preview-test?sk-preview=1", (route) => route.fulfill({
    contentType: "text/html", body: '<!doctype html><html><body><p data-sk="text">Ready content</p></body></html>',
  }));
  await page.goto("http://localhost/skelcast-preview-test?sk-preview=1");
  const state = await page.evaluate(async (url) => {
    const { createSkeletonPreviewController, setSkeletonPreview } = await import(url);
    const root = document.documentElement;
    const before = root.outerHTML;
    let reads = 0;
    let subscriptions = 0;
    const controller = createSkeletonPreviewController({ enabled: true,
      getSearch: () => { reads += 1; return location.search; },
      subscribe: () => { subscriptions += 1; return () => {}; },
    });
    controller.sync();
    setSkeletonPreview(true, { opacity: 1 });
    const enabled = root.hasAttribute("data-sk-preview");
    controller.dispose();
    return { enabled, reads, subscriptions, unchanged: root.outerHTML === before };
  }, moduleUrl);
  expect(state).toEqual({ enabled: false, reads: 0, subscriptions: 0, unchanged: true });
});
