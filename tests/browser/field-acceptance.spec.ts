import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import vue from "@vitejs/plugin-vue";
import { test, expect, type Page, type Route } from "@playwright/test";
import { assertSkeletonState } from "../../.agents/skills/skelcast/scripts/assert-skeleton-state.mjs";

// Request outcomes are controlled at HTTP boundaries; component state is never assigned by tests.
test.describe.configure({ mode: "default" });
const css = await readFile(new URL("../../src/skeleton.css", import.meta.url), "utf8");
const bundles: Record<string, string> = {};
const stories = [
  { id: "story-1", title: "A returned headline", points: 0 },
  { id: "story-2", title: "Another returned headline", points: 12 },
];
const common = {
  scope: "#stories", empty: "#empty", error: "#error", spinner: ".spinner",
  staticContent: [
    { selector: "#heading", text: "Latest stories" },
    { selector: "#description", text: "Stories from the feed." },
  ],
  controls: ["#search", "#reload"],
};
const loading = {
  ...common, state: "loading" as const, placeholderCount: 6,
  fields: [{ selector: ".title", count: 3 }, { selector: ".points", count: 3 }],
  rows: { selector: "article", count: 3 },
};
const success = {
  ...common, state: "success" as const,
  fields: [
    { selector: ".title", values: stories.map(story => story.title) },
    { selector: ".points", values: stories.map(story => String(story.points)) },
  ],
  rows: { selector: "article", count: stories.length },
};

test.beforeAll(async () => {
  for (const [framework, entry] of Object.entries({ react: "react.tsx", vue: "vue.ts" })) {
    const result = await build({
      configFile: false, logLevel: "silent", plugins: [vue()],
      define: { "process.env.NODE_ENV": '"production"' },
      esbuild: { jsx: "automatic" },
      build: { write: false, lib: {
        entry: fileURLToPath(new URL(`./fixtures/${entry}`, import.meta.url)), formats: ["es"],
      } },
    });
    const outputs = Array.isArray(result) ? result : [result];
    const chunk = outputs.flatMap(output => "output" in output ? output.output : [])
      .find(output => output.type === "chunk" && output.isEntry);
    if (!chunk || chunk.type !== "chunk") throw new Error(`Missing ${framework} acceptance fixture`);
    bundles[framework] = chunk.code;
  }
});

async function mount(page: Page, framework: string) {
  await page.route("http://localhost/field-acceptance", route => route.fulfill({ contentType: "text/html",
    body: `<!doctype html><html><head><style>${css}</style><style>
      body { font: 16px/24px sans-serif; margin: 20px; } article { padding: 12px; }
    </style></head><body><div id="app"></div><script type="module" src="/fixture.js"></script></body></html>`,
  }));
  await page.route("http://localhost/fixture.js", route => route.fulfill({
    contentType: "text/javascript", body: bundles[framework]!,
  }));
  await page.goto("http://localhost/field-acceptance");
}

for (const framework of ["react", "vue"]) {
  test(`${framework}: HTTP loading, success, empty, failure and retry satisfy field acceptance`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    let response: Route | undefined;
    await page.route("http://localhost/api/stories", route => { response = route; });
    await mount(page, framework);
    await assertSkeletonState(page, loading);
    const keys = await page.locator("article").evaluateAll(rows => rows.map(row => row.getAttribute("data-row-key")));
    expect(keys).toEqual(["sk:stories:0", "sk:stories:1", "sk:stories:2"]);
    await expect(page.locator("#stories a")).toHaveCount(0);
    await expect(page.locator(".label")).toHaveText(["Points:", "Points:", "Points:"]);
    await expect(page.locator(".label[data-sk]")).toHaveCount(0);
    await expect.poll(() => Boolean(response)).toBe(true);
    await response!.fulfill({ json: stories });
    await assertSkeletonState(page, success);
    await expect(page.locator(".title a").first()).toHaveAttribute("href", "/story/story-1");

    response = undefined;
    await page.locator("#reload").click();
    await assertSkeletonState(page, loading);
    expect(await page.locator("article").evaluateAll(rows => rows.map(row => row.getAttribute("data-row-key")))).toEqual(keys);
    await expect.poll(() => Boolean(response)).toBe(true);
    await response!.fulfill({ json: [] });
    await assertSkeletonState(page, { ...common, state: "empty", rows: { selector: "article", count: 0 } });

    response = undefined;
    await page.locator("#reload").click();
    await assertSkeletonState(page, loading);
    await expect.poll(() => Boolean(response)).toBe(true);
    await response!.fulfill({ status: 503, json: { message: "Unavailable" } });
    await assertSkeletonState(page, { ...common, state: "error", rows: { selector: "article", count: 0 } });

    response = undefined;
    await page.locator("#reload").click();
    await assertSkeletonState(page, loading);
    await expect.poll(() => Boolean(response)).toBe(true);
    await response!.fulfill({ json: stories });
    await assertSkeletonState(page, success);
    expect(errors).toEqual([]);
  });

  test(`${framework}: a transport failure terminates placeholders`, async ({ page }) => {
    await page.route("http://localhost/api/stories", route => route.abort("failed"));
    await mount(page, framework);
    await assertSkeletonState(page, { ...common, state: "error", rows: { selector: "article", count: 0 } });
  });
}

async function synthetic(page: Page) {
  // Deliberately broken markup below tests rejection, not application integration.
  await page.setContent(`<style>${css}</style><h1 id="heading">Latest stories</h1>
    <p id="description">Stories from the feed.</p><input id="search"><section id="stories" aria-busy="true">
    <button id="reload">Reload</button><article><h2 class="title" data-sk="text" data-sk-loading="true"></h2>
    <span class="points" data-sk="text" data-sk-loading="true" data-sk-inline="true"></span></article></section>`);
}
const singleLoading = { ...loading, timeout: 100, placeholderCount: 2,
  fields: [{ selector: ".title", count: 1 }, { selector: ".points", count: 1 }],
  rows: { selector: "article", count: 1 } };

test("acceptance accepts an unmodified fixture and rejects incorrect returned values", async ({ page }) => {
  await synthetic(page);
  await assertSkeletonState(page, singleLoading);
  await page.locator("#stories").evaluate(root => {
    root.setAttribute("aria-busy", "false");
    root.querySelectorAll("[data-sk-loading]").forEach(field => field.setAttribute("data-sk-loading", "false"));
    root.querySelector(".title")!.textContent = "An incorrect headline";
    root.querySelector(".points")!.textContent = "0";
  });
  await expect(assertSkeletonState(page, { ...common, state: "success", timeout: 100,
    fields: [{ selector: ".title", values: ["The returned headline"] }] })).rejects.toThrow();
});

for (const defect of ["static heading", "static description", "static ancestor", "control", "business text", "action", "zero geometry", "missing painter", "spinner", "missing loading binding"]) {
  test(`acceptance rejects ${defect}`, async ({ page }) => {
    await synthetic(page);
    await page.evaluate(defect => {
      const root = document.querySelector("#stories")!;
      const title = document.querySelector<HTMLElement>(".title")!;
      if (defect === "static heading") document.querySelector("#heading")!.setAttribute("data-sk", "text");
      if (defect === "static description") document.querySelector("#description")!.setAttribute("data-sk", "text");
      if (defect === "static ancestor") document.body.setAttribute("data-sk", "block");
      if (defect === "control") document.querySelector("#reload")!.setAttribute("data-sk", "text");
      if (defect === "business text") title.textContent = "Leaked data";
      if (defect === "action") title.innerHTML = '<a href="/story/placeholder"></a>';
      if (defect === "zero geometry") title.style.cssText = "width: 0; height: 0; overflow: hidden";
      if (defect === "missing painter") document.querySelector("style")!.remove();
      if (defect === "spinner") root.insertAdjacentHTML("beforeend", '<div class="spinner">Loading</div>');
      if (defect === "missing loading binding") title.removeAttribute("data-sk-loading");
    }, defect);
    await expect(assertSkeletonState(page, singleLoading)).rejects.toThrow();
  });
}

test("acceptance rejects a stranded terminal painter and a conflated empty/error UI", async ({ page }) => {
  await synthetic(page);
  await page.locator("#stories").evaluate(root => {
    root.setAttribute("aria-busy", "false");
    root.insertAdjacentHTML("beforeend", '<p id="empty">No stories found.</p><p id="error">Failed</p>');
  });
  await expect(assertSkeletonState(page, { ...common, state: "empty", timeout: 100 })).rejects.toThrow();
  await page.locator('[data-sk-loading="true"]').evaluateAll(fields => fields.forEach(field => field.setAttribute("data-sk-loading", "false")));
  await expect(assertSkeletonState(page, { ...common, state: "empty", timeout: 100 })).rejects.toThrow();
});

test("independent regions retain their own lifecycle without hiding the owner's stranded fields", async ({ page }) => {
  await synthetic(page);
  await page.locator("#stories").evaluate(root => {
    root.setAttribute("aria-busy", "false");
    root.querySelectorAll("[data-sk-loading]").forEach(field => field.setAttribute("data-sk-loading", "false"));
    root.querySelector(".title")!.textContent = "A returned headline";
    root.querySelector(".points")!.textContent = "0";
    root.insertAdjacentHTML("beforeend", '<div class="avatar-owner"><div data-sk="image" data-sk-loading="true"></div></div>');
  });
  const ready = { ...common, state: "success" as const, timeout: 100,
    fields: [{ selector: ".title", values: ["A returned headline"] }, { selector: ".points", values: ["0"] }] };
  await expect(assertSkeletonState(page, ready)).rejects.toThrow();
  await assertSkeletonState(page, { ...ready, independentRegions: [".avatar-owner"] });
  await page.locator(".points").evaluate(field => field.setAttribute("data-sk-loading", "true"));
  await expect(assertSkeletonState(page, { ...ready, independentRegions: [".avatar-owner"] })).rejects.toThrow();
});
