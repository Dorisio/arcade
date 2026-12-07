import js from "@eslint/js";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";
import importPlugin from "eslint-plugin-import";
import jsxA11yPlugin from "eslint-plugin-jsx-a11y";

const browserGlobals = {
  window: "readonly",
  document: "readonly",
  navigator: "readonly",
  location: "readonly",
  localStorage: "readonly",
  sessionStorage: "readonly",
  fetch: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  Response: "readonly",
  Request: "readonly",
  Headers: "readonly",
  Blob: "readonly",
  File: "readonly",
  FormData: "readonly",
  FileReader: "readonly",
  XMLHttpRequest: "readonly",
  WebSocket: "readonly",
  Event: "readonly",
  EventTarget: "readonly",
  MessageEvent: "readonly",
  StorageEvent: "readonly",
  setTimeout: "readonly",
  setInterval: "readonly",
  clearTimeout: "readonly",
  clearInterval: "readonly",
  setImmediate: "readonly",
  clearImmediate: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  console: "readonly",
  HTMLElement: "readonly",
  HTMLDivElement: "readonly",
  HTMLButtonElement: "readonly",
  HTMLInputElement: "readonly",
  HTMLTextAreaElement: "readonly",
  HTMLSelectElement: "readonly",
  HTMLFormElement: "readonly",
  HTMLAnchorElement: "readonly",
  HTMLSpanElement: "readonly",
  HTMLParagraphElement: "readonly",
  HTMLHeadingElement: "readonly",
  IntersectionObserver: "readonly",
  MutationObserver: "readonly",
  ResizeObserver: "readonly",
  PerformanceObserver: "readonly",
  performance: "readonly",
  PerformanceEntry: "readonly",
  PerformanceNavigationTiming: "readonly",
  PerformanceObserverInit: "readonly",
  caches: "readonly",
  indexedDB: "readonly",
  IDBDatabase: "readonly",
  IDBObjectStore: "readonly",
  IDBIndex: "readonly",
  IDBCursor: "readonly",
  IDBTransaction: "readonly",
  IDBRequest: "readonly",
  DOMException: "readonly",
  BroadcastChannel: "readonly",
  Notification: "readonly",
  NotificationPermission: "readonly",
  ServiceWorkerRegistration: "readonly",
  PushSubscription: "readonly",
  atob: "readonly",
  btoa: "readonly",
  confirm: "readonly",
  prompt: "readonly",
  MouseEvent: "readonly",
  Node: "readonly",
  FetchEvent: "readonly",
  BufferSource: "readonly",
  JSX: "readonly",
};

const nodeGlobals = {
  ...browserGlobals,
  __dirname: "readonly",
  __filename: "readonly",
  Buffer: "readonly",
  process: "readonly",
  global: "readonly",
  require: "readonly",
  NodeJS: "readonly",
};

const serviceWorkerGlobals = {
  self: "readonly",
  importScripts: "readonly",
  define: "readonly",
  URL: "readonly",
  Response: "readonly",
  Request: "readonly",
  caches: "readonly",
  FetchEvent: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  textErr: "writable",
  err: "writable",
  e: "writable",
  t: "writable",
  n: "writable",
  _: "writable",
  i: "writable",
  q: "writable",
  s: "writable",
};

const testGlobals = {
  describe: "readonly",
  it: "readonly",
  test: "readonly",
  expect: "readonly",
  beforeEach: "readonly",
  afterEach: "readonly",
  beforeAll: "readonly",
  afterAll: "readonly",
  vi: "readonly",
};

export default [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "dist/**",
      "build/**",
      ".git/**",
      ".pnpm/**",
    ],
  },

  // Service workers - MUST BE FIRST
  {
    files: ["public/sw.js", "public/service-worker.js", "public/workbox-*.js"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "module",
      globals: serviceWorkerGlobals,
    },
    rules: {
      "no-unused-vars": "off",
      "no-undef": "off",
      "no-cond-assign": "off",
      "no-func-assign": "off",
      "no-empty": "off",
    },
  },

  // JavaScript files
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "module",
      globals: nodeGlobals,
    },
    rules: {
      ...js.configs.recommended.rules,
    },
  },

  // TypeScript and TSX files
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
        project: "./tsconfig.json",
        warnOnUnsupportedTypeScriptVersion: true,
      },
      globals: {
        ...nodeGlobals,
        ...browserGlobals,
        React: "readonly",
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
      "@next/next": nextPlugin,
      import: importPlugin,
      "jsx-a11y": jsxA11yPlugin,
    },
    rules: {
      "@typescript-eslint/explicit-function-return-type": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-var-requires": "warn",
      "react/no-unknown-property": "off",
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/jsx-no-target-blank": "off",
      "react/no-unescaped-entities": "warn",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@next/next/no-html-link-for-pages": "warn",
      "import/no-anonymous-default-export": "warn",
      "jsx-a11y/alt-text": [
        "warn",
        {
          elements: ["img"],
          img: ["Image"],
        },
      ],
      "jsx-a11y/aria-props": "warn",
      "jsx-a11y/aria-proptypes": "warn",
      "jsx-a11y/aria-unsupported-elements": "warn",
      "jsx-a11y/role-has-required-aria-props": "warn",
      "jsx-a11y/role-supports-aria-props": "warn",
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },

  // Test files - override rules (MUST BE AFTER TypeScript config)
  {
    files: [
      "**/*.test.{ts,tsx}",
      "**/*.spec.{ts,tsx}",
      "**/__tests__/**/*.{ts,tsx}",
      "e2e/**/*.ts",
      "src/test/**/*.{ts,tsx}",
    ],
    languageOptions: {
      globals: {
        ...testGlobals,
        ...browserGlobals,
        global: "readonly",
        Response: "readonly",
        MessageEvent: "readonly",
        StorageEvent: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-var-requires": "off",
      "no-unused-vars": "off",
      "no-undef": "off",
    },
  },
];
