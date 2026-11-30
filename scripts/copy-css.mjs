import { copyFile } from "node:fs/promises";

await copyFile(new URL("../src/skeleton.css", import.meta.url), new URL("../dist/skeleton.css", import.meta.url));
