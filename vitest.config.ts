import { defineConfig } from "vitest/config";

// Tests import sibling packages from src/, not their built dist/. Setting
// conditions replaces Vite's defaults, so they are listed again here.
const source = "@speechdeck/source";

export default defineConfig({
  resolve: { conditions: [source, "module", "browser", "development|production"] },
  ssr: { resolve: { conditions: [source, "module", "node", "development|production"] } },
  test: {
    include: ["packages/*/src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
