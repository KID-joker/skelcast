import type { SkeletonListPlan } from "../../src/index.js";
import type { Product } from "./types.js";

/** Demo-only placeholder registry, shared by the React and Vue examples. */
export const skeletonData = {
  products: {
    scope: "products",
    count: 6,
    createItem: (): Product => ({
      id: "",
      title: "",
      description: "",
      cover: "",
      price: 0,
      enabled: false,
      tags: [],
      author: { name: "" },
    }),
    getKey: (product: Product) => product.id,
  } satisfies SkeletonListPlan<Product>,
};
