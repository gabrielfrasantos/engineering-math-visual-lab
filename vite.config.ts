import { defineConfig } from "vitest/config";

export default defineConfig({
    // Relative addresses, so that the page works under any path.
    base: "./",
    build: { target: "es2022", chunkSizeWarningLimit: 800 },
    test: { include: ["test/*.test.ts"] }
});
