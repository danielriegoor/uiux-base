import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    cssCodeSplit: true,
    lib: {
      entry: {
        components: resolve(import.meta.dirname, "src/bundle.ts"),
        kanban: resolve(import.meta.dirname, "src/kanban/bundle.ts"),
        media: resolve(import.meta.dirname, "src/media/bundle.ts")
      },
      formats: ["es"],
      fileName: (_format, entry) => entry === "components" ? "index.js" : `${entry}.js`
    },
    rolldownOptions: {
      external: [
        "@dnd-kit/core",
        "@dnd-kit/sortable",
        "@dnd-kit/utilities",
        "@radix-ui/react-checkbox",
        "@radix-ui/react-dialog",
        "@radix-ui/react-dropdown-menu",
        "@radix-ui/react-select",
        "@radix-ui/react-slot",
        "@radix-ui/react-tabs",
        "@radix-ui/react-tooltip",
        "@tanstack/react-table",
        "class-variance-authority",
        "clsx",
        "lucide-react",
        "react",
        "react-dom",
        "react/jsx-runtime",
        "sonner",
        "tailwind-merge",
        "uiux-base-app-kit"
      ]
    }
  },
  test: {
    maxWorkers: 2,
    environment: "jsdom",
    setupFiles: "../../vitest.setup.ts"
  }
});
