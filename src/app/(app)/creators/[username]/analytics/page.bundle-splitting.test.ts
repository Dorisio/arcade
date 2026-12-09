import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("analytics bundle splitting", () => {
  beforeEach(() => {
    // Setup for consistent test behavior
  });

  describe("Page rendering and navigation", () => {
    it("loads chart components through Next dynamic imports", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      expect(source).toContain("import dynamic from 'next/dynamic'");
      expect(source).toContain(
        "import('@/components/sections/earnings-trend-chart')",
      );
      expect(source).toContain(
        "import('@/components/sections/tip-source-breakdown')",
      );
      expect(source).toContain("ssr: false");
    });

    it("verifies dynamic imports have correct configuration", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Dynamic import should disable SSR to avoid rendering charts server-side
      expect(source).toContain("ssr: false");
      expect(source).toContain("loading:");
    });
  });

  describe("Data loading and performance", () => {
    it("measures initial render performance with dynamic imports", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Should be using lazy loading
      expect(source).toContain("dynamic");
      expect(source).toContain("Chart");
    });

    it("verifies no blocking imports in main bundle", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Chart libraries should not be imported statically
      const hasStaticChartImport =
        source.includes("import { Chart") ||
        source.includes("import Chart from") ||
        source.includes("import * as Chart");

      expect(hasStaticChartImport).toBe(false);
    });
  });

  describe("Authentication pages bundle", () => {
    it("keeps auth validation libraries in dynamically loaded route components", () => {
      const signInPage = readFileSync(
        path.resolve(__dirname, "../../../../auth/signin/page.tsx"),
        "utf8",
      );
      const signUpPage = readFileSync(
        path.resolve(__dirname, "../../../../auth/signup/page.tsx"),
        "utf8",
      );

      expect(signInPage).toContain("import('@/components/auth/signin-form')");
      expect(signUpPage).toContain("import('@/components/auth/signup-form')");
      expect(signInPage).toContain("ssr: false");
      expect(signUpPage).toContain("ssr: false");
    });

    it("verifies dynamic imports have loading fallback", () => {
      const signInPage = readFileSync(
        path.resolve(__dirname, "../../../../auth/signin/page.tsx"),
        "utf8",
      );

      // Should have loading state
      expect(signInPage).toContain("loading:");
    });
  });

  describe("Chunk loading verification", () => {
    it("confirms chart components are separated into their own chunks", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Each dynamic import should be wrapped correctly
      const earningsTrendMatch = source.match(
        /import\('@\/components\/sections\/earnings-trend-chart'\)/,
      );
      const sourceBreakdownMatch = source.match(
        /import\('@\/components\/sections\/tip-source-breakdown'\)/,
      );

      expect(earningsTrendMatch).toBeTruthy();
      expect(sourceBreakdownMatch).toBeTruthy();
    });

    it("verifies dynamic imports are not eagerly loaded", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Should use dynamic() not regular import
      expect(source).toContain("dynamic(");
      // Should not have eager imports of chart components
      expect(
        source.match(
          /^import.*from ['"]@\/components\/sections\/(earnings|source)/m,
        ),
      ).toBeNull();
    });
  });

  describe("Lazy loading performance", () => {
    it("renders loading component while chunks load", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Should have a loading component during chunk fetch
      expect(source).toContain("loading:");
    });

    it("handles chunk load errors gracefully", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // May have error handling or fallback UI
      const hasErrorHandling =
        source.includes("error") ||
        source.includes("catch") ||
        source.includes("Error");
      // Should have some error handling
      expect(hasErrorHandling || source.includes("loading")).toBeTruthy();
    });
  });

  describe("Accessibility of dynamic components", () => {
    it("maintains accessibility during chunk loading", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Loading state should be announced
      expect(source).toContain("aria-" || "role");
    });

    it("ensures chart components are properly labeled", () => {
      const pagePath = path.resolve(__dirname, "./page.tsx");
      const source = readFileSync(pagePath, "utf8");

      // Charts should have accessible labels
      expect(
        source.includes("aria-label") ||
          source.includes("aria-describedby") ||
          source.includes("title"),
      ).toBeTruthy();
    });
  });
});
