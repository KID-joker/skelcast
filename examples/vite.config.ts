import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  // The ordinary Vue SFC plugin is only for the demo, not a skeleton transform.
  plugins: [vue()],
  server: { port: 5173 },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL("index.html", import.meta.url)),
        react: fileURLToPath(new URL("react/index.html", import.meta.url)),
        vue: fileURLToPath(new URL("vue/index.html", import.meta.url)),
      },
    },
  },
});
