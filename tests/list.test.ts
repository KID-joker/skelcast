import { describe, expect, it, vi } from "vitest";
import { skList } from "../src/list.js";
import { skeletonData } from "../examples/shared/skeleton.data.js";

describe("skList", () => {
  it("creates independent defaults and stable keys without polluting business IDs", () => {
    const first = skList(undefined, true, skeletonData.products);
    const second = skList(undefined, true, skeletonData.products);
    expect(first).toHaveLength(6);
    expect(first.map((row) => row.key)).toEqual(second.map((row) => row.key));
    expect(new Set(first.map((row) => row.key)).size).toBe(6);
    expect(first[0]!.value.id).toBe("");
    expect(first[0]!.value.price).toBe(0);
    expect(first[0]!.value.enabled).toBe(false);
    first[0]!.value.tags.push("changed");
    first[0]!.value.author.name = "changed";
    expect(first[1]!.value.tags).toEqual([]);
    expect(first[1]!.value.author.name).toBe("");
    expect(second[0]!.value.author.name).toBe("");
  });

  it("preserves real object identity and never invokes the placeholder factory after loading", () => {
    const createItem = vi.fn(() => ({ id: "", title: "" }));
    const plan = { scope: "test", count: 2, createItem, getKey: (item: { id: string }) => item.id };
    const item = { id: "hello", title: "real" };
    const rows = skList([item], false, plan);
    expect(rows[0]!.value).toBe(item);
    expect(rows[0]!.placeholder).toBe(false);
    expect(rows[0]!.key).not.toBe(skList([], true, plan)[0]!.key);
    createItem.mockClear();
    expect(skList([], false, plan)).toEqual([]);
    expect(skList(null, false, plan)).toEqual([]);
    expect(createItem).not.toHaveBeenCalled();
  });

  it("uses the declared count, including zero, and rejects invalid repetition counts", () => {
    expect(skList([], true, { ...skeletonData.products, count: 0 })).toEqual([]);
    for (const count of [-1, 1.5, Infinity, NaN]) {
      expect(() => skList([], true, { ...skeletonData.products, count })).toThrow(RangeError);
    }
    expect(() => skList([], true, { ...skeletonData.products, scope: " " })).toThrow(TypeError);
  });
});
