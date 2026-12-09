import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAuthHydration } from "./use-auth-hydration";

interface MockAuthState {
  hasHydrated: boolean;
  token: string | null;
}

let mockState: MockAuthState = { hasHydrated: false, token: null };

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: vi.fn((selector?: (state: MockAuthState) => unknown) => {
    if (!selector) return mockState;
    return selector(mockState);
  }),
}));

vi.mock("@/lib/sdk-client", () => ({
  updateSDKToken: vi.fn(),
  getSDKClient: vi.fn(() => ({
    setToken: vi.fn(),
    clearToken: vi.fn(),
    getConfig: vi.fn(() => ({ token: null })),
  })),
  initSDKClient: vi.fn(),
}));

describe("useAuthHydration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = { hasHydrated: false, token: null };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("reports hasHydrated=false and no token before rehydration completes", () => {
      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.hasHydrated).toBe(false);
      expect(result.current.token).toBeNull();
    });

    it("provides callback function for token restoration", () => {
      const callback = vi.fn();
      const { result } = renderHook(() => useAuthHydration(callback));

      expect(result.current).toBeDefined();
      expect(typeof result.current.hasHydrated).toBe("boolean");
    });

    it("handles undefined callback gracefully", () => {
      expect(() => {
        renderHook(() => useAuthHydration(undefined));
      }).not.toThrow();
    });
  });

  describe("State updates", () => {
    it("reports hasHydrated=true and the restored token once rehydration completes", () => {
      mockState = { hasHydrated: true, token: "restored-token" };

      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.hasHydrated).toBe(true);
      expect(result.current.token).toBe("restored-token");
    });

    it("transitions from hydrating to hydrated state", () => {
      const { result, rerender } = renderHook(() => useAuthHydration());

      expect(result.current.hasHydrated).toBe(false);

      mockState = { hasHydrated: true, token: "token-123" };
      rerender();

      expect(result.current.hasHydrated).toBe(true);
      expect(result.current.token).toBe("token-123");
    });

    it("updates token value when hydration state changes", () => {
      const { result, rerender } = renderHook(() => useAuthHydration());

      mockState = { hasHydrated: true, token: "initial-token" };
      rerender();

      expect(result.current.token).toBe("initial-token");

      mockState = { hasHydrated: true, token: "updated-token" };
      rerender();

      expect(result.current.token).toBe("updated-token");
    });
  });

  describe("Token restoration callback", () => {
    it("does not call onTokenRestored while hydration is still pending", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: false, token: null };

      renderHook(() => useAuthHydration(onTokenRestored));

      expect(onTokenRestored).not.toHaveBeenCalled();
    });

    it("calls onTokenRestored with the restored token once hydration completes", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: true, token: "my-token" };

      renderHook(() => useAuthHydration(onTokenRestored));

      expect(onTokenRestored).toHaveBeenCalledWith("my-token");
    });

    it("calls onTokenRestored with null when hydration completes with no session", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: true, token: null };

      renderHook(() => useAuthHydration(onTokenRestored));

      expect(onTokenRestored).toHaveBeenCalledWith(null);
    });
  });

  describe("Edge cases", () => {
    it("works without an onTokenRestored callback", () => {
      mockState = { hasHydrated: true, token: "some-token" };

      expect(() => renderHook(() => useAuthHydration())).not.toThrow();
    });

    it("handles token with special characters", () => {
      const specialToken =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0";
      mockState = { hasHydrated: true, token: specialToken };

      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.token).toBe(specialToken);
    });

    it("handles empty token string", () => {
      mockState = { hasHydrated: true, token: "" };

      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.token).toBe("");
    });
  });

  describe("Cleanup", () => {
    it("handles cleanup on unmount without errors", () => {
      const { unmount } = renderHook(() => useAuthHydration());

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not invoke callbacks after unmount", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: true, token: "token" };
      const { unmount } = renderHook(() => useAuthHydration(onTokenRestored));

      // Clear the initial call
      vi.clearAllMocks();

      unmount();

      // Change state after unmount
      mockState = { hasHydrated: true, token: "new-token" };

      expect(onTokenRestored).not.toHaveBeenCalled();
    });
  });
});
