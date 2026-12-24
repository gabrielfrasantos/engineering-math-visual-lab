import { defineConfig } from "cf/config";

export default defineConfig({
    worker: {
        name: "engineering-math-visual-lab-deploy",
        compatibilityDate: "2026-12-17",
        workersDev: false,
        previewUrls: false
    }
});
