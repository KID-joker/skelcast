import { describe, expect, it, vi } from "vitest";
import { observeImage, type ImageState } from "../src/image.js";

function fixture({ complete = false, width = 100, src = "/a.png" } = {}) {
  const image = document.createElement("img");
  if (src) image.setAttribute("src", src);
  Object.defineProperty(image, "complete", { configurable: true, value: complete });
  Object.defineProperty(image, "naturalWidth", { configurable: true, value: width });
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  image.decode = vi.fn(() => promise);
  const states: ImageState[] = [];
  const stop = observeImage(image, (state) => { states.push(state); });
  return { image, states, stop, resolve, reject };
}

describe("image lifecycle", () => {
  it("handles cached images and waits for decoding before ready", async () => {
    const { states, resolve } = fixture({ complete: true });
    expect(states).toEqual(["loading", "decoding"]);
    resolve();
    await Promise.resolve();
    expect(states.at(-1)).toBe("ready");
  });

  it("does not eagerly decode a lazy image that is still waiting to load", async () => {
    const { image, states, resolve } = fixture();
    expect(image.decode).not.toHaveBeenCalled();
    image.dispatchEvent(new Event("load"));
    expect(states.at(-1)).toBe("decoding");
    resolve();
    await Promise.resolve();
    expect(states.at(-1)).toBe("ready");
  });

  it("ends with an empty or static error state instead of spinning indefinitely", async () => {
    const empty = fixture({ complete: true, src: "" });
    expect(empty.states).toEqual(["empty"]);
    expect(fixture({ complete: true, width: 0 }).states.at(-1)).toBe("error");
    const failed = fixture();
    failed.image.dispatchEvent(new Event("load"));
    failed.reject(new Error("bad encoding"));
    await Promise.resolve();
    expect(failed.states.at(-1)).toBe("error");
  });

  it("does not allow an in-flight decode to overwrite a newer error", async () => {
    const { image, states, resolve } = fixture({ complete: true });
    image.dispatchEvent(new Event("error"));
    resolve();
    await Promise.resolve();
    expect(states.at(-1)).toBe("error");
  });

  it("ignores obsolete resources and removes listeners on disposal", async () => {
    const old = fixture({ complete: true });
    old.image.setAttribute("src", "/b.png");
    old.resolve();
    await Promise.resolve();
    expect(old.states).not.toContain("ready");
    old.stop();
    const count = old.states.length;
    old.image.dispatchEvent(new Event("load"));
    old.image.dispatchEvent(new Event("error"));
    expect(old.states).toHaveLength(count);

    const disposed = fixture({ complete: true });
    disposed.stop();
    disposed.resolve();
    await Promise.resolve();
    expect(disposed.states).not.toContain("ready");
  });
});
