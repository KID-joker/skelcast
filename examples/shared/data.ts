import type { Product } from "./types.js";

/** Real demo fixtures, kept separate from the single placeholder registry. */
export const products: Product[] = [
  { id: "01", title: "A pause in the mountains", description: "Follow the ridgeline at a slower pace. Between distant clouds and shifting shadows, leave a little room to breathe.", cover: "/images/landscape.svg", price: 128, enabled: true, tags: ["Mountains"], author: { name: "Field Notes" } },
  { id: "02", title: "Along the open coast", description: "Walk the shoreline and let your footsteps find the rhythm of the tide.", cover: "/images/coast.svg", price: 96, enabled: true, tags: ["Coast"], author: { name: "Field Notes" } },
  { id: "03", title: "Time for a cup of coffee", description: "Open a book and find a seat by the window. Watch the light move slowly across the table.", cover: "/images/still-life.svg", price: 68, enabled: false, tags: ["Everyday"], author: { name: "Field Notes" } },
  { id: "04", title: "Growing at its own pace", description: "In a quiet corner of the city, collect leaves, rain, and small signs of the changing seasons.", cover: "/images/landscape.svg", price: 89, enabled: true, tags: ["Nature"], author: { name: "Field Notes" } },
  { id: "05", title: "Missing image fallback", description: "This item has no image URL. A static block reserves its space without an endless loading animation.", cover: "", price: 0, enabled: false, tags: [], author: { name: "Example" } },
  { id: "06", title: "Failed image fallback", description: "This URL intentionally fails so you can inspect the image error state and its static fallback block.", cover: "/images/intentionally-missing.svg", price: 0, enabled: false, tags: [], author: { name: "Example" } },
];

export const trend = [28, 46, 38, 68, 54, 84, 72, 95];
