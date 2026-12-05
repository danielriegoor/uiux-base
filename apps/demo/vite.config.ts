import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { appBuildOptions } from "../../vite.app-build.ts";
import { guardOptionalFeatureChunks } from "./src/build/optional-chunks.ts";

export default defineConfig({
  plugins: [react(), tailwindcss(), guardOptionalFeatureChunks()],
  build: appBuildOptions,
  test: {
    maxWorkers: 2,
    environment: "jsdom",
    setupFiles: "../../vitest.setup.ts"
  }
});
