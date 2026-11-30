import { rm } from "node:fs/promises";

// Remove stale outputs from deleted or moved source files before packaging.
await rm(new URL("../dist/", import.meta.url), { recursive: true, force: true });
