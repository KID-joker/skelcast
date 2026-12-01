import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import ts from "typescript";

const css = await readFile(new URL("../../src/skeleton.css", import.meta.url), "utf8");

async function fixture(page: Page) {
  // Synthetic markup only: no business page, server, login, real API or mounted chart.
  await page.setContent(`<!doctype html><html><head><style>${css}</style><style>
    body { margin: 24px; font: 16px/24px sans-serif; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
    .card { min-width: 0; border: 1px solid #ddd; padding: 12px; }
    h3, p { font: inherit; margin: 8px 0; }
    .chart { height: 140px; --sk-height: 140px; }
    @media (max-width: 600px) { .grid { grid-template-columns: minmax(0, 1fr); } }
  </style></head><body>
    <div class="grid">${Array.from({ length: 3 }, () => `<article class="card">
      <div data-sk="image" data-sk-loading="true"></div>
      <h3 data-sk="text" data-sk-loading="true" data-sk-width="medium"></h3>
      <p data-sk="text" data-sk-loading="true" data-sk-lines="3"></p>
    </article>`).join("")}</div>
    <section data-sk-scope="independent" data-sk-loading="true">
      <p id="ready" data-sk="text" data-sk-loading="false" data-sk-lines="2">Fixture text<br>Another line</p>
    </section>
    <div id="unknown" data-sk="unrecognized" data-sk-loading="true"></div>
    <div class="chart" data-sk="block" data-sk-loading="true"></div>
  </body></html>`);
}

test("empty leaves reserve space and reuse the responsive grid", async ({ page }, testInfo) => {
  await fixture(page);
  expect((await page.locator('.card p').first().boundingBox())!.height).toBe(72);
  expect((await page.locator('#unknown').boundingBox())!.height).toBe(192);
  const image = (await page.locator('[data-sk="image"]').first().boundingBox())!;
  expect(image.width / image.height).toBeCloseTo(16 / 9, 1);
  const cards = await page.locator('.card').all();
  expect((await cards[0]!.boundingBox())!.y).toBe((await cards[1]!.boundingBox())!.y);
  await page.screenshot({ path: testInfo.outputPath("skeleton-fixture.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 800 });
  expect((await cards[1]!.boundingBox())!.y).toBeGreaterThan((await cards[0]!.boundingBox())!.y);
});

test("only the document root animates; late leaves inherit its current phase", async ({ page }) => {
  await fixture(page);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sk-phase"))).not.toBe("200%");
  const result = await page.evaluate(() => {
    const late = document.createElement("div");
    late.dataset.sk = "block";
    late.dataset.skLoading = "true";
    document.body.append(late);
    return {
      phase: getComputedStyle(document.documentElement).getPropertyValue("--sk-phase"),
      latePhase: getComputedStyle(late).getPropertyValue("--sk-phase"),
      lateAnimation: getComputedStyle(late, "::after").animationName,
      rootAnimations: document.getAnimations().filter((animation) =>
        animation instanceof CSSAnimation && animation.animationName === "sk-clock" &&
        (animation.effect as KeyframeEffect).target === document.documentElement).length,
      allAnimations: document.getAnimations().length,
    };
  });
  expect(result.phase).toBe(result.latePhase);
  expect(result.lateAnimation).toBe("none");
  expect(result.rootAnimations).toBe(1);
  expect(result.allAnimations).toBe(1);
});

test("overlay leaves real layout/content untouched and respects independent loading", async ({ page }) => {
  await fixture(page);
  expect(await page.locator('#ready').evaluate((node) => getComputedStyle(node, "::after").content)).toBe("none");
  const before = await page.locator('body').boundingBox();
  const text = await page.locator('#ready').textContent();
  await page.evaluate(() => { document.documentElement.dataset.skPreview = "overlay"; });
  expect(await page.locator('body').boundingBox()).toEqual(before);
  expect((await page.locator('.card p').first().boundingBox())!.height).toBe(72);
  expect((await page.locator('#unknown').boundingBox())!.height).toBe(192);
  expect(await page.locator('#ready').textContent()).toBe(text);
  expect(await page.locator('#ready').getAttribute('data-sk-loading')).toBe("false");
  expect(await page.locator('#ready').evaluate((node) => getComputedStyle(node, "::after").position)).toBe("absolute");
  expect(await page.locator('#ready').evaluate((node) => getComputedStyle(node, "::after").opacity)).toBe("0.45");
  expect(await page.locator('#ready').evaluate((node) => getComputedStyle(node, "::after").pointerEvents)).toBe("none");
});

test("preview navigation restores native CSS priority and leaves loading geometry intact", async ({ page }) => {
  await page.route("http://localhost/skelcast-preview-test", (route) => route.fulfill({
    contentType: "text/html", body: "<!doctype html><html><body></body></html>",
  }));
  await page.goto("http://localhost/skelcast-preview-test");
  await fixture(page);
  const source = await readFile(new URL("../../src/preview.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  // This synthetic module represents a development transform; raw ESM is disabled.
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(
    `import.meta.env = { DEV: true, PROD: false };\n${outputText}`,
  ).toString("base64")}`;
  const result = await page.evaluate(async (url) => {
    const { createSkeletonPreviewController } = await import(url);
    const root = document.documentElement;
    root.setAttribute("data-sk-preview", "previous-mode");
    root.style.setProperty("--sk-preview-opacity", "0.2", "important");
    const before = document.body.innerHTML;
    const height = document.querySelector('.card p')!.getBoundingClientRect().height;
    let search = "?sk-preview=0.6";
    let navigate!: () => void;
    let unsubscribed = 0;
    const controller = createSkeletonPreviewController({ enabled: true, root, getSearch: () => search,
      subscribe: (sync: () => void) => { navigate = sync; return () => { unsubscribed += 1; }; } });
    const enabledOpacity = getComputedStyle(document.querySelector('#ready')!, "::after").opacity;
    search = "?sk-preview=1";
    navigate();
    const opaque = getComputedStyle(document.querySelector('#ready')!, "::after").opacity;
    search = "";
    navigate();
    const removed = { enabled: root.hasAttribute("data-sk-preview"),
      opacity: root.style.getPropertyValue("--sk-preview-opacity"),
      priority: root.style.getPropertyPriority("--sk-preview-opacity") };
    controller.dispose();
    controller.dispose();
    search = "?sk-preview=0.9";
    navigate();
    return { enabledOpacity, opaque, removed, unsubscribed,
      restoredMode: root.getAttribute("data-sk-preview"),
      restoredPriority: root.style.getPropertyPriority("--sk-preview-opacity"),
      contentsUnchanged: before === document.body.innerHTML,
      heightUnchanged: height === document.querySelector('.card p')!.getBoundingClientRect().height };
  }, moduleUrl);
  expect(result.enabledOpacity).toBe("0.6");
  expect(result.opaque).toBe("1");
  expect(result.removed).toEqual({ enabled: false, opacity: "0.2", priority: "important" });
  expect(result.unsubscribed).toBe(1);
  expect(result.restoredMode).toBe("previous-mode");
  expect(result.restoredPriority).toBe("important");
  expect(result.contentsUnchanged).toBe(true);
  expect(result.heightUnchanged).toBe(true);
});

test("reduced motion and image failures produce static placeholders", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fixture(page);
  const result = await page.evaluate(() => {
    const image = document.querySelector<HTMLElement>('[data-sk="image"]')!;
    image.dataset.skLoading = "false";
    image.dataset.skFallback = "true";
    return {
      animations: document.getAnimations().length,
      phase: getComputedStyle(image).getPropertyValue("--sk-phase"),
      background: getComputedStyle(image, "::after").backgroundImage,
    };
  });
  expect(result.animations).toBe(0);
  expect(result.phase.trim()).toBe("50%");
  expect(result.background).toBe("none");
});

test("the image controller handles native decoding, cache hits and broken resources", async ({ page }) => {
  const source = await readFile(new URL("../../src/image.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
  const result = await page.evaluate(async (url) => {
    const { observeImage } = await import(url);
    const track = (image: HTMLImageElement, terminal: string) => new Promise<string[]>((resolve) => {
      const states: string[] = [];
      const dispose = observeImage(image, (state: string) => {
        states.push(state);
        if (state === terminal) queueMicrotask(() => { dispose(); resolve(states); });
      });
    });
    const image = new Image();
    image.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="8" height="4"/%3E';
    const loading = await track(image, "ready");
    const cached = await track(image, "ready");
    const broken = new Image();
    broken.src = "data:image/png;base64,invalid";
    const failed = await track(broken, "error");
    return { loading, cached, failed };
  }, moduleUrl);
  expect(result.loading).toEqual(["loading", "decoding", "ready"]);
  expect(result.cached).toEqual(["loading", "decoding", "ready"]);
  expect(result.failed.at(-1)).toBe("error");
});
