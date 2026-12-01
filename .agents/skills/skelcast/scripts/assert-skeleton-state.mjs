import assert from "node:assert/strict";
import { expect } from "@playwright/test";

/** Test-only checks against source-authored expectations; never import into an application. */
export async function assertSkeletonState(page, contract) {
  const { state, scope, fields = [], staticContent, controls = [], empty, error,
    spinner, independentRegions = [], rows, timeout = 5000 } = contract;
  assert(["loading", "success", "empty", "error"].includes(state), "Unknown acceptance state");
  assert(scope && empty && error, "Declare the module scope and distinct empty/error selectors");
  assert(empty !== error, "Empty and error must have distinct selectors");
  assert(staticContent?.length, "Declare representative static content exclusions");
  if (state === "loading") {
    assert(Number.isInteger(contract.placeholderCount) && contract.placeholderCount > 0,
      "Loading requires a positive expected placeholder count");
    assert(fields.length > 0 && fields.every(field => Number.isInteger(field.count) && field.count > 0),
      "Declare each pending field selector and positive count");
  }
  if (state === "success") {
    assert(fields.length > 0 && fields.every(field => field.values?.length > 0),
      "Success requires expected response-field values");
  }

  const region = page.locator(scope);
  await expect(region).toHaveCount(1, { timeout });
  await expect(region).toBeVisible({ timeout });
  await expect(region).toHaveAttribute("aria-busy", String(state === "loading"), { timeout });

  // Selectors come from source review; these queries do not infer field provenance.
  for (const item of staticContent) {
    const leaf = page.locator(item.selector);
    await expect(leaf).toHaveCount(1, { timeout });
    await expect(leaf).toBeVisible({ timeout });
    await expect(leaf).toHaveText(item.text, { timeout });
    expect(await leaf.evaluate(element => Boolean(element.closest("[data-sk]") ||
      element.querySelector("[data-sk]"))), `Static content is marked: ${item.selector}`).toBe(false);
  }
  for (const selector of controls) {
    const control = page.locator(selector);
    await expect(control).toHaveCount(1, { timeout });
    expect(await control.evaluate(element => Boolean(element.closest("[data-sk]") ||
      element.querySelector("[data-sk]"))), `Control is marked: ${selector}`).toBe(false);
  }

  const pendingIssues = () => region.evaluate((root, options) => {
    const excluded = element => options.independentRegions.some(selector =>
      [...root.querySelectorAll(selector)].some(owner => owner === element || owner.contains(element)));
    const pending = [...root.querySelectorAll('[data-sk][data-sk-loading="true"]')].filter(el => !excluded(el));
    const issues = [];
    if (pending.length !== options.count) issues.push(`Expected ${options.count} pending leaves; got ${pending.length}`);
    if (!options.loading) return issues;
    const action = 'a[href],button,input,select,textarea,[role="button"],[contenteditable]:not([contenteditable="false"])';
    for (const leaf of pending) {
      const box = leaf.getBoundingClientRect();
      const style = getComputedStyle(leaf);
      const painter = getComputedStyle(leaf, "::after");
      if (leaf.textContent?.trim()) issues.push("Pending field contains business text");
      if (leaf.closest(action) || leaf.querySelector(action)) issues.push("Pending field exposes an action/control");
      if (box.width <= 0 || box.height <= 0 || style.visibility !== "visible" || Number(style.opacity) === 0 ||
          leaf.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false)
        issues.push("Pending field does not reserve visible space");
      if (painter.content === "none" || painter.content === "normal" || painter.display === "none" ||
          painter.visibility !== "visible" || Number(painter.opacity) === 0 ||
          !(parseFloat(painter.width) > 0 && parseFloat(painter.height) > 0) || painter.backgroundImage === "none")
        issues.push("Pending field has no visible shared painter");
    }
    return issues;
  }, { independentRegions, count: state === "loading" ? contract.placeholderCount : 0, loading: state === "loading" });
  await expect.poll(pendingIssues, { timeout, message: `${scope}: ${state} skeleton acceptance` }).toEqual([]);

  for (const field of fields) {
    const leaves = region.locator(field.selector);
    await expect(leaves).toHaveCount(state === "loading" ? field.count : field.values.length, { timeout });
    for (const leaf of await leaves.all()) {
      await expect(leaf).toBeVisible({ timeout });
      await expect(leaf).toHaveAttribute("data-sk", /^(text|image|block)$/, { timeout });
      await expect(leaf).toHaveAttribute("data-sk-loading", String(state === "loading"), { timeout });
    }
    if (state === "success") await expect(leaves).toHaveText(field.values, { timeout });
  }
  if (rows) await expect(region.locator(rows.selector)).toHaveCount(rows.count, { timeout });
  if (state === "loading" && spinner) await expect(region.locator(spinner)).toBeHidden({ timeout });
  await expect(region.locator(empty))[state === "empty" ? "toBeVisible" : "toBeHidden"]({ timeout });
  await expect(region.locator(error))[state === "error" ? "toBeVisible" : "toBeHidden"]({ timeout });
}
