# Configuration Files

This folder contains secondary and optional configuration files for build tools and services.

## Contents

### Testing & Quality
- **vitest.config.ts** - Unit test configuration (Vitest)
- **vitest.memory.config.ts** - Memory profiling test configuration
- **playwright.config.ts** - E2E test configuration (Playwright)
- **playwright-visual.config.ts** - Visual regression test setup
- **stryker.conf.mjs** - Mutation testing configuration (Stryker)
- **lighthouserc.cjs** - Lighthouse CI configuration

### Error Tracking
- **sentry.client.config.ts** - Browser error tracking setup
- **sentry.server.config.ts** - Server error tracking setup
- **sentry.edge.config.ts** - Edge function error tracking setup

### Deployment
- **vercel.json** - Vercel deployment configuration

## Root-Level Configs

The following essential configs remain at the project root for tool discovery:
- **next.config.js** - Next.js build configuration
- **tsconfig.json** - TypeScript configuration
- **eslint.config.mjs** - ESLint linting rules
- **.prettierrc** - Code formatter configuration
- **.prettierignore** - Prettier ignore patterns
- **postcss.config.js** - PostCSS configuration
- **tailwind.config.ts** - Tailwind CSS configuration

## Why This Organization?

- **Root-level configs**: Tools like Next.js, ESLint, TypeScript, and Prettier require configs at the project root for automatic discovery
- **Nested configs**: Testing and deployment tools support explicit config paths in package.json scripts, so they're organized here to reduce root clutter
