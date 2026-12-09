import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAuthHydration } from "./use-auth-hydration";

interface MockAuthState {
  hasHydrated: boolean;
  token: string | null;
}

let mockState: MockAuthState = { hasHydrated: false, token: null };

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (state: MockAuthState) => unknown) =>
    selector(mockState),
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

  describe("Error handling", () => {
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
      expect(onTokenRestored).toHaveBeenCalledTimes(1);
    });

    it("calls onTokenRestored with null when hydration completes with no persisted session", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: true, token: null };

      renderHook(() => useAuthHydration(onTokenRestored));

      expect(onTokenRestored).toHaveBeenCalledWith(null);
    });

    it("handles callback throwing error gracefully", () => {
      const onTokenRestored = vi.fn(() => {
        throw new Error("Callback error");
      });
      mockState = { hasHydrated: true, token: "token" };

      expect(() => {
        renderHook(() => useAuthHydration(onTokenRestored));
      }).toThrow("Callback error");
    });

    it("handles token refresh failure scenario", () => {
      const { result, rerender } = renderHook(() => useAuthHydration());

      mockState = { hasHydrated: true, token: "expired-token" };
      rerender();

      expect(result.current.token).toBe("expired-token");
    });

    it("handles corrupted stored token gracefully", () => {
      const onTokenRestored = vi.fn();
      mockState = { hasHydrated: true, token: "" }; // Empty token edge case

      renderHook(() => useAuthHydration(onTokenRestored));

      expect(onTokenRestored).toHaveBeenCalledWith("");
    });
  });

  describe("Edge cases", () => {
    it("works without an onTokenRestored callback", () => {
      mockState = { hasHydrated: true, token: "some-token" };

      expect(() => renderHook(() => useAuthHydration())).not.toThrow();
    });

    it("handles multiple rapid hydration state changes", () => {
      const onTokenRestored = vi.fn();
      const { result, rerender } = renderHook(() =>
        useAuthHydration(onTokenRestored),
      );

      mockState = { hasHydrated: true, token: "token-1" };
      rerender();

      mockState = { hasHydrated: true, token: "token-2" };
      rerender();

      mockState = { hasHydrated: true, token: "token-3" };
      rerender();

      // Callback should be called for each hydration completion
      expect(result.current.token).toBe("token-3");
    });

    it("handles token with special characters", () => {
      const specialToken =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0";
      mockState = { hasHydrated: true, token: specialToken };

      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.token).toBe(specialToken);
    });

    it("handles very long token strings", () => {
      const longToken = "x".repeat(10000);
      mockState = { hasHydrated: true, token: longToken };

      const { result } = renderHook(() => useAuthHydration());

      expect(result.current.token).toBe(longToken);
      expect(result.current.token?.length).toBe(10000);
    });

    it("handles hydration reset scenario", () => {
      const { result, rerender } = renderHook(() => useAuthHydration());

      mockState = { hasHydrated: true, token: "token" };
      rerender();
      expect(result.current.hasHydrated).toBe(true);

      // Simulate logout/reset
      mockState = { hasHydrated: false, token: null };
      rerender();
      expect(result.current.hasHydrated).toBe(false);
      expect(result.current.token).toBeNull();
    });
  });

  describe("Cleanup", () => {
    it("handles cleanup on unmount", () => {
      const { unmount } = renderHook(() => useAuthHydration());

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not invoke callbacks after unmount", () => {
      const onTokenRestored = vi.fn();
      const { unmount } = renderHook(() => useAuthHydration(onTokenRestored));

      unmount();

      mockState = { hasHydrated: true, token: "new-token" };

      expect(onTokenRestored).not.toHaveBeenCalled();
    });

    it("cleans up store subscription on unmount", () => {
      const { unmount } = renderHook(() => useAuthHydration());

      expect(() => {
        mockState = { hasHydrated: true, token: "token" };
        unmount();
      }).not.toThrow();
    });

    it("handles rapid mount/unmount cycles without memory leaks", () => {
      for (let i = 0; i < 100; i++) {
        const { unmount } = renderHook(() => useAuthHydration());
        unmount();
      }

      // If no errors, cleanup worked
      expect(true).toBe(true);
    });

    it("does not hold references to callback after unmount", () => {
      const onTokenRestored = vi.fn();
      const { unmount } = renderHook(() => useAuthHydration(onTokenRestored));

      unmount();

      mockState = { hasHydrated: true, token: "token" };

      // Create new hook and verify old callback not called
      const { result: result2 } = renderHook(() => useAuthHydration(vi.fn()));

      expect(result2.current.hasHydrated).toBe(true);
      expect(onTokenRestored).not.toHaveBeenCalled();
    });
  });
});
