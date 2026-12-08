# Test Suite Failure Investigation Report

## Executive Summary

43 failing tests traced to 6 root causes across test setup, SDK client initialization, error handling, and mock coverage. No test files are truly uncollectable—they fail during setup or contain genuine implementation issues.

---

## Findings by Category

### Category 1: Dashboard Page Tests (19 failures)

**File**: `src/app/(app)/creators/[username]/dashboard/__tests__/page.test.tsx`

**Status**: Tests collect successfully (21 describe blocks) but all render-related tests fail.

**Root Cause #1 - SDK Client Initialization Order**

The auth store's `persist` middleware calls `updateSDKToken()` during hydration in `onRehydrateStorage`:

```typescript
// src/stores/auth-store.ts:153
onRehydrateStorage: () => (state) => {
  try {
    updateSDKToken(state?.token ?? null);  // Called too early
  } catch (error) {
    // Error caught but root cause not fixed
  }
  state?.setHasHydrated(true);
}
```

`updateSDKToken()` calls `getSDKClient()`, which calls `initSDKClient()`. However, in test environments:
- Zustand's persist middleware hydrates asynchronously
- `useAuthStore.setState()` in `beforeEach` triggers hydration
- The auth store tries to sync the SDK client *before* the test has mocked the network layer
- `sdkClient` is `null` when first accessed; initialization tries to call `useAuthStore.getState()` again

Error: `Cannot read properties of undefined (reading 'getState')` at `initSDKClient:41`

Also, localhost connection errors (ECONNREFUSED on 127.0.0.1:3000 and ::1:3000) indicate the SDK client is attempting real HTTP requests during initialization, even though no actual requests should be made in tests. These are unhandled promise rejections that crash the test process.

**Root Cause #2 - Missing Mock for `client.getCreatorProfile()`**

The `CreatorCollaborations` component calls `client.getCreatorProfile(username)`:

```typescript
// src/components/sections/creator-collaborations.tsx:63
client
  .getCreatorProfile(username)  // <-- NOT MOCKED
  .then((profile) => { ... })
```

The test mock in dashboard page test only mocks `useDorisio` to return a client stub, but `client.getCreatorProfile` is not implemented:

```typescript
vi.mock("dorisio-sdk/react", () => ({
  useDorisio: vi.fn(() => ({
    client: { isTransactionVerified: vi.fn() },  // getCreatorProfile missing
  })),
}));
```

Result: `TypeError: client.getCreatorProfile is not a function` when component mounts.

**Error Manifesto**:
- "Should not already be working" (React concurrent render scheduling issue, cascading from unmounted root)
- "TypeError: client.getCreatorProfile is not a function"
- "Failed to sync SDK client token during auth rehydration: TypeError: Cannot read properties of undefined"
- Multiple ECONNREFUSED errors to localhost:3000

---

### Category 2: use-wallet Hook Tests (1 failure)

**File**: `src/hooks/use-wallet.test.ts`

**Status**: 71 tests total; 1 fails: "passes through error state"

**Root Cause - Error Type Mismatch**

Test expects hook to return error as a **string**:

```typescript
// src/hooks/use-wallet.test.ts:387
expect(result.current.error).toBe("Failed to fetch wallets");
```

But the hook returns the error as-is from the SDK (an **Error object**):

```typescript
// src/hooks/use-wallet.ts:232
return {
  // ...
  error,  // <-- Raw Error object from sdkUseWallet()
  // ...
}
```

The `mapWalletError()` function exists and converts errors to strings, but it's never called on the `error` property. The function signature returns `string`, but it's not applied.

Expected behavior: Hook should map errors through `mapWalletError()` before exposing them.

**Error**: 
```
expected Error: Failed to fetch wallets to be 'Failed to fetch wallets' // Object.is equality
Received: Error { message: "Failed to fetch wallets" }
```

---

### Category 3: DorisioButton Tests (0 failures)

**File**: `src/components/sections/dorisio-button.test.tsx`

**Status**: 17 tests collected and pass ✓

No issues found. Tests are well-mocked.

---

### Category 4: CreatorSearchBar Tests (0 failures)

**File**: `src/components/sections/creator-search-bar.test.tsx`

**Status**: 23 tests collected and pass ✓

No issues found. Tests run correctly when isolated.

---

### Category 5: SDK Usage Examples Tests (2 failures)

**File**: `src/lib/sdk-usage-examples.test.ts`

**Status**: 15 tests total; 2 fail

**Root Cause #1 - SDK Constructor Parameter Mismatch**

Test creates error with 3 parameters:

```typescript
// src/lib/sdk-usage-examples.test.ts:323
const expiredError = new DorisioError(
  "Challenge expired",
  400,  // status code as 2nd param
  "CHALLENGE_EXPIRED",  // code as 3rd param
);
expect(expiredError.code).toBe("CHALLENGE_EXPIRED");
```

But `DorisioError` from the SDK may not accept code as third parameter, or the parameter order is different. The error's `code` property is not being set.

Result: `expected 400 to be 'CHALLENGE_EXPIRED'` — the error code is the HTTP status 400, not the string code.

**Root Cause #2 - Retry Backoff Not Detecting Non-Retryable Errors**

Test expects 4xx client errors to be retried 1 time (fail immediately):

```typescript
// src/lib/sdk-usage-examples.test.ts:155
let attempts = 0;
const fn = async () => {
  attempts++;
  throw new DorisioError("Invalid tip amount");
};

await expect(
  retryWithBackoff(fn, {
    retries: 3,
    // ...
  }),
).rejects.toThrow("Invalid tip amount");

expect(attempts).toBe(1); // Never retried
```

But `attempts` is 4, meaning the function retried on a 4xx error when it shouldn't have.

The `retryWithBackoff()` utility may not be correctly identifying and classifying DorisioError instances, or not checking the error status/code correctly.

**Errors**:
```
expected 400 to be 'CHALLENGE_EXPIRED'
expected 4 to be 1 // Never retried, but did retry 4 times
```

---

### Category 6: Localhost Connection Failures

**Source**: Multiple test files report ECONNREFUSED errors to localhost:3000, 127.0.0.1:3000, ::1:3000

These are unhandled promise rejections that crash the test run:

```
AggregateError: 
  code: 'ECONNREFUSED',
  [errors]: [
    Error: connect ECONNREFUSED ::1:3000,
    Error: connect ECONNREFUSED 127.0.0.1:3000
  ]
```

**Root Cause**: SDK client's `getBaseUrl()` defaults to `http://localhost:3000` when environment variables are not set:

```typescript
// src/lib/sdk-client.ts:14-23
function getBaseUrl(): string {
  if (typeof window === 'undefined') {
    return process.env.API_URL || 'http://localhost:3000';  // <-- Default
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';  // <-- Default
}
```

In test environment (happy-dom, not jsdom or node):
- These defaults are active
- SDK client initialization in components (like `CreatorCollaborations`) makes real HTTP requests
- No actual server is running on localhost:3000
- Requests fail with ECONNREFUSED
- Errors are not caught properly and become unhandled rejections

**Mitigation**: Environment variables must be set before SDK client initialization. The test setup should mock or stub these requests, or the SDK client should not make requests during initialization in test mode.

---

### Category 7: Vitest Configuration Warnings

**File**: `vitest.config.ts`

**Current Setup**:
```typescript
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    // ... rest
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

**Warnings Reported**:
- `__dirname` compatibility warning in ESM context
- `configLoader: 'native'` compatibility warning (likely from a Vitest or build tool flag)

**Root Cause**: The config uses `fileURLToPath(import.meta.url)` which is correct for ESM, but some tool or plugin is expecting `configLoader: 'native'` to be set or is incompatible with ESM __dirname derivation.

**Status**: This is non-critical (warnings, not errors) but should be addressed for clean CI.

---

## Test File Status Matrix

| File | Collection | Total | Pass | Fail | Root Cause |
|------|-----------|-------|------|------|-----------|
| `dorisio-button.test.tsx` | ✓ | 17 | 17 | 0 | None |
| `creator-search-bar.test.tsx` | ✓ | 23 | 23 | 0 | None |
| `page.test.tsx` (dashboard) | ✓ | 21 | 2 | 19 | SDK init + missing mock |
| `use-wallet.test.ts` | ✓ | 71 | 70 | 1 | Error type mismatch |
| `sdk-client.test.ts` | ✓ | 22 | 22 | 0 | None |
| `sdk-usage-examples.test.ts` | ✓ | 15 | 13 | 2 | DorisioError constructor + retry logic |
| Other analytics/hooks | ✓ (individual) | ~ | ~ | ~ | Likely same SDK init issue when run as suite |

---

## Missing SDK Methods Mocked

The dashboard test mock is incomplete. It needs:

```typescript
vi.mock("dorisio-sdk/react", () => ({
  useDorisio: vi.fn(() => ({
    client: { 
      isTransactionVerified: vi.fn(),
      getCreatorProfile: vi.fn(),  // <-- MISSING
      // Add any other methods used by components
    },
  })),
}));
```

---

## Recommendations

### Fix Priority

1. **High**: SDK client initialization in auth store (affects 19+ tests)
   - Fix the circular dependency: `updateSDKToken() → getSDKClient() → initSDKClient() → useAuthStore.getState()`
   - Ensure SDK client initialization is deferred until after test setup completes

2. **High**: Add missing mock for `client.getCreatorProfile()` in dashboard tests (affects 19 tests)

3. **Medium**: Map error types in `useWallet` hook before exposing (affects 1 test)

4. **Medium**: Fix `DorisioError` constructor usage in SDK usage examples (affects 2 tests)

5. **Medium**: Ensure `retryWithBackoff` correctly classifies 4xx errors as non-retryable (affects 1 test)

6. **Low**: Vitest configuration ESM warnings (warnings only, no functional impact)

7. **Low**: Environment variable defaults for localhost (should mock instead of relying on defaults)

### Architecture Fixes Needed

- **Auth store hydration**: Decouple SDK client initialization from Zustand persist middleware, or guard against uninitialized state
- **Test isolation**: Mock SDK client methods at the boundary (`dorisio-sdk/react`) before any components mount
- **Error handling**: Ensure all error objects are transformed to user-friendly strings before being exposed from hooks/utilities
- **Network requests**: SDK client should not make requests during initialization; all network calls should be explicit and mockable

---

## Verification Checklist

- [ ] Individual test files pass when run in isolation
- [ ] Full test suite passes (`pnpm test:run`)
- [ ] No unhandled promise rejections (ECONNREFUSED errors)
- [ ] No "Should not already be working" React errors
- [ ] No async/state pollution between tests
- [ ] `pnpm lint` passes
- [ ] `pnpm type-check` passes
- [ ] `pnpm build` passes
