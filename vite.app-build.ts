import type { UserConfig } from "vite";

export const appBuildOptions = {
  rolldownOptions: {
    output: {
      codeSplitting: {
        groups: [
          {
            name: "vendor-react",
            test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            priority: 30
          },
          {
            name: "vendor-table",
            test: /node_modules[\\/]@tanstack[\\/](react-table|table-core)[\\/]/,
            priority: 25
          },
          {
            name: "vendor-dnd",
            test: /node_modules[\\/]@dnd-kit[\\/]/,
            priority: 26
          },
          {
            name: "vendor-forms",
            test: /node_modules[\\/](react-hook-form|zod)[\\/]/,
            priority: 26
          },
          {
            name: "vendor-query",
            test: /node_modules[\\/]@tanstack[\\/](react-query|query-core)[\\/]/,
            priority: 26
          },
          {
            name: "vendor-radix",
            test: /node_modules[\\/]@radix-ui[\\/]/,
            priority: 20
          },
          {
            name: "vendor-icons",
            test: /node_modules[\\/]lucide-react[\\/]/,
            priority: 20
          },
          {
            name: "vendor-feedback",
            test: /node_modules[\\/](sonner|cmdk|class-variance-authority|clsx|tailwind-merge)[\\/]/,
            priority: 15
          },
          {
            name: "vendor",
            test: /node_modules[\\/]/,
            priority: 1
          }
        ]
      }
    }
  }
} satisfies UserConfig["build"];
