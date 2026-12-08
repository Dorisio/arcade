import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    exclude: [
      "node_modules",
      "dist",
      ".idea",
      ".git",
      ".cache",
      "e2e/**",
      "**/*.visual.spec.ts",
      "**/playwright.config.ts",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
    env: {
      VITEST: "true",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "dorisio-runtime/react": path.resolve(
        __dirname,
        "./node_modules/dorisio-runtime/react/index.js",
      ),
      "dorisio-runtime": path.resolve(
        __dirname,
        "./node_modules/dorisio-runtime/index.js",
      ),
    },
  },
});
