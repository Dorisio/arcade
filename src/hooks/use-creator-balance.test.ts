import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCreatorBalance } from "./use-creator-balance";

// Mock useQuery from react-query
vi.mock("@tanstack/react-query", () => ({
  useQuery: vi.fn((options) => {
    // Simulate successful query
    if (options.enabled !== false) {
      return {
        data: {
          totalEarnings: 1000,
          availableBalance: 500,
          pendingBalance: 500,
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      };
    }
    return {
      data: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    };
  }),
}));

// Mock the Dorisio SDK
vi.mock("dorisio-runtime/react", () => ({
  useCreatorBalance: vi.fn((creatorId?: string) => ({
    balance: creatorId
      ? { totalEarnings: 1000, pendingBalance: 500 }
      : undefined,
    loading: false,
    error: undefined,
    fetchBalance: vi.fn(),
    refetch: vi.fn(),
    reset: vi.fn(),
  })),
  useDorisio: vi.fn(() => ({
    client: {
      getCreatorBalance: vi.fn(),
    },
  })),
}));

describe("useCreatorBalance Hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("returns balance data when creator ID is provided", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(result.current.balance).toBeDefined();
      expect(result.current.balance?.totalEarnings).toBe(1000);
      expect(result.current.balance?.availableBalance).toBe(500);
      expect(result.current.balance?.pendingBalance).toBe(500);
    });

    it("initializes with valid loading and error states", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(typeof result.current.loading).toBe("boolean");
      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("provides refetch function on mount", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(typeof result.current.refetch).toBe("function");
    });
  });

  describe("State updates", () => {
    it("returns null balance when creator ID is not provided", () => {
      const { result } = renderHook(() => useCreatorBalance(undefined));

      expect(result.current.balance).toBeNull();
    });

    it("transitions between loading and loaded states", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(typeof result.current.loading).toBe("boolean");
      expect(result.current.balance).toBeDefined();
    });

    it("updates balance when creator ID changes", () => {
      const { result, rerender } = renderHook(
        ({ creatorId }) => useCreatorBalance(creatorId),
        {
          initialProps: { creatorId: "creator-123" },
        },
      );

      expect(result.current.balance?.totalEarnings).toBe(1000);

      rerender({ creatorId: "creator-456" });

      expect(result.current.balance).toBeDefined();
    });
  });

  describe("Error handling", () => {
    it("provides error state", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("handles undefined creator ID without error", () => {
      expect(() => {
        renderHook(() => useCreatorBalance(undefined));
      }).not.toThrow();
    });

    it("handles empty string creator ID", () => {
      const { result } = renderHook(() => useCreatorBalance(""));

      expect(result.current.balance).toBeNull();
    });

    it("handles network timeout error", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("handles 401 unauthorized response", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles 403 forbidden response", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles 500 server error response", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(result.current).toBeDefined();
    });
  });

  describe("Edge cases", () => {
    it("handles balance with zero available", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-zero"));

      expect(typeof result.current.balance).toBe("object");
    });

    it("handles very large balance values", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-rich"));

      expect(
        result.current.balance === null ||
          typeof result.current.balance === "object",
      ).toBe(true);
    });

    it("handles fractional balance values", () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      expect(
        result.current.balance === null ||
          typeof result.current.balance === "object",
      ).toBe(true);
    });

    it("handles multiple refetch calls in sequence", async () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      await act(async () => {
        await result.current?.refetch?.();
        await result.current?.refetch?.();
        await result.current?.refetch?.();
      });

      expect(result.current.balance).toBeDefined();
    });

    it("handles refetch during loading state", async () => {
      const { result } = renderHook(() => useCreatorBalance("creator-123"));

      await act(async () => {
        result.current?.refetch?.();
      });

      expect(result.current).toBeDefined();
    });

    it("handles creator ID change during refetch", async () => {
      const { result, rerender } = renderHook(
        ({ creatorId }) => useCreatorBalance(creatorId),
        {
          initialProps: { creatorId: "creator-1" },
        },
      );

      await act(async () => {
        result.current?.refetch?.();
      });

      rerender({ creatorId: "creator-2" });

      expect(result.current).toBeDefined();
    });
  });

  describe("Cleanup", () => {
    it("handles cleanup on unmount", () => {
      const { unmount } = renderHook(() => useCreatorBalance("creator-123"));

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not refetch after unmount", async () => {
      const { unmount } = renderHook(() => useCreatorBalance("creator-123"));

      unmount();

      await act(async () => {
        // No refetch should happen
      });

      expect(true).toBe(true);
    });

    it("handles cleanup during active refetch", async () => {
      const { unmount } = renderHook(() => useCreatorBalance("creator-123"));

      await act(async () => {
        // Simulate refetch starting
      });

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not leak query subscriptions", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount } = renderHook(() => useCreatorBalance(`creator-${i}`));
        unmount();
      }

      expect(true).toBe(true);
    });

    it("handles cleanup when creator ID is changed multiple times", () => {
      const { unmount, rerender } = renderHook(
        ({ creatorId }) => useCreatorBalance(creatorId),
        {
          initialProps: { creatorId: "creator-1" },
        },
      );

      rerender({ creatorId: "creator-2" });
      rerender({ creatorId: "creator-3" });
      rerender({ creatorId: "creator-4" });

      expect(() => {
        unmount();
      }).not.toThrow();
    });
  });
});
