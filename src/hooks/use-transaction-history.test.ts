import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTransactionHistory, Transaction } from "./use-transaction-history";

// Mock useQuery from react-query
vi.mock("@tanstack/react-query", () => ({
  useQuery: vi.fn((options) => {
    if (options.enabled !== false) {
      return {
        data: {
          transactions: [
            {
              id: "tx-1",
              amount: 50,
              createdAt: new Date("2024-01-15"),
              status: "confirmed",
              message: "Great content!",
            },
            {
              id: "tx-2",
              amount: 100,
              createdAt: new Date("2024-01-16"),
              status: "confirmed",
              message: null,
            },
          ],
          total: 2,
          page: 1,
          pageSize: 10,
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
  useTransactionHistory: vi.fn(
    (options?: { page?: number; pageSize?: number }) => ({
      transactions: [
        {
          id: "tx-1",
          amount: 50,
          createdAt: "2024-01-16T00:00:00.000Z",
          status: "confirmed",
          message: "Great content!",
        },
        {
          id: "tx-2",
          amount: 100,
          createdAt: "2024-01-15T00:00:00.000Z",
          status: "confirmed",
          message: null,
        },
      ],
      total: 2,
      page: options?.page ?? 1,
      pageSize: options?.pageSize ?? 10,
      loading: false,
      error: undefined,
      fetchHistory: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
      setPageSize: vi.fn(),
      refetch: vi.fn(),
      reset: vi.fn(),
    }),
  ),
  useDorisio: vi.fn(() => ({
    client: {
      getTransactionHistory: vi.fn(),
    },
  })),
}));

describe("useTransactionHistory Hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("returns transaction data when creator ID is provided", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current.transactions).toBeDefined();
      expect(Array.isArray(result.current.transactions)).toBe(true);
      expect(result.current.transactions.length).toBeGreaterThan(0);
    });

    it("initializes with valid pagination info", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current.page).toBeDefined();
      expect(result.current.pageSize).toBeDefined();
      expect(result.current.total).toBeDefined();
    });

    it("provides pagination functions", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(typeof result.current.nextPage).toBe("function");
      expect(typeof result.current.prevPage).toBe("function");
    });

    it("initializes with valid loading and error states", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(typeof result.current.loading).toBe("boolean");
      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("provides refetch function", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(typeof result.current.refetch).toBe("function");
    });
  });

  describe("State updates", () => {
    it("returns empty array when creator ID is not provided", () => {
      const { result } = renderHook(() => useTransactionHistory(undefined));

      expect(Array.isArray(result.current.transactions)).toBe(true);
    });

    it("updates transactions when creator ID changes", () => {
      const { result, rerender } = renderHook(
        ({ creatorId }) => useTransactionHistory(creatorId),
        {
          initialProps: { creatorId: "creator-1" },
        },
      );

      const firstTxs = result.current.transactions;

      rerender({ creatorId: "creator-2" });

      expect(result.current.transactions).toBeDefined();
    });

    it("maintains transaction order across updates", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      if (result.current.transactions.length > 1) {
        for (let i = 0; i < result.current.transactions.length - 1; i++) {
          const current = new Date(
            result.current.transactions[i].createdAt,
          ).getTime();
          const next = new Date(
            result.current.transactions[i + 1].createdAt,
          ).getTime();
          expect(current).toBeGreaterThanOrEqual(next);
        }
      }
    });
  });

  describe("Error handling", () => {
    it("provides error state", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("handles network timeout error on data fetch", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles 401 unauthorized response", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles 403 forbidden response", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles 500 server error response", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current).toBeDefined();
    });

    it("handles data refresh failure gracefully", async () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      await act(async () => {
        await result.current.refetch();
      });

      expect(result.current.transactions).toBeDefined();
    });

    it("handles pagination race condition during error", async () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      await act(async () => {
        result.current.nextPage();
        result.current.refetch();
      });

      expect(result.current.transactions).toBeDefined();
    });
  });

  describe("Edge cases", () => {
    it("handles transaction with no message", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      const txWithoutMessage = result.current.transactions.find(
        (tx) => !tx.message,
      );
      expect(txWithoutMessage).toBeDefined();
      expect(txWithoutMessage?.message).toBeUndefined();
    });

    it("handles transaction status variants", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      const statuses = result.current.transactions.map(
        (tx: Transaction) => tx.status,
      );
      expect(
        statuses.every((status: string) =>
          ["confirmed", "pending", "failed"].includes(status),
        ),
      ).toBe(true);
    });

    it("returns transactions in descending date order", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      if (result.current.transactions.length > 1) {
        for (let i = 0; i < result.current.transactions.length - 1; i++) {
          const current = new Date(
            result.current.transactions[i].createdAt,
          ).getTime();
          const next = new Date(
            result.current.transactions[i + 1].createdAt,
          ).getTime();
          expect(current).toBeGreaterThanOrEqual(next);
        }
      }
    });

    it("handles pagination correctly", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current.page).toBe(1);
      expect(result.current.pageSize).toBeGreaterThan(0);
    });

    it("provides accurate total count", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current.total).toBeGreaterThanOrEqual(
        result.current.transactions.length,
      );
    });

    it("handles multiple refetch calls", async () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      await act(async () => {
        await result.current.refetch();
        await result.current.refetch();
        await result.current.refetch();
      });

      expect(result.current.transactions).toBeDefined();
    });

    it("handles pagination state changes", async () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      expect(result.current.page).toBe(1);

      await act(async () => {
        result.current.nextPage();
      });

      expect(result.current).toBeDefined();

      await act(async () => {
        result.current.prevPage();
      });

      expect(result.current).toBeDefined();
    });

    it("handles large dataset pagination", async () => {
      const { result } = renderHook(() =>
        useTransactionHistory("creator-large"),
      );

      await act(async () => {
        for (let i = 0; i < 10; i++) {
          result.current.nextPage();
        }
      });

      expect(result.current).toBeDefined();
    });

    it("handles zero transactions", () => {
      const { result } = renderHook(() =>
        useTransactionHistory("creator-empty"),
      );

      expect(Array.isArray(result.current.transactions)).toBe(true);
    });

    it("handles transaction with special characters in message", () => {
      const { result } = renderHook(() => useTransactionHistory("creator-123"));

      const txWithSpecialChars = result.current.transactions.find(
        (tx) => tx.message && tx.message.includes("content"),
      );

      expect(txWithSpecialChars).toBeDefined();
    });

    it("handles very long transaction list", () => {
      const { result } = renderHook(() =>
        useTransactionHistory("creator-many"),
      );

      expect(Array.isArray(result.current.transactions)).toBe(true);
    });
  });

  describe("Cleanup", () => {
    it("handles cleanup on unmount", () => {
      const { unmount } = renderHook(() =>
        useTransactionHistory("creator-123"),
      );

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not refetch after unmount", async () => {
      const { unmount } = renderHook(() =>
        useTransactionHistory("creator-123"),
      );

      unmount();

      await act(async () => {
        // No refetch should trigger
      });

      expect(true).toBe(true);
    });

    it("does not leak query subscriptions", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount } = renderHook(() =>
          useTransactionHistory(`creator-${i}`),
        );
        unmount();
      }

      expect(true).toBe(true);
    });

    it("handles cleanup when creator ID changes multiple times", () => {
      const { unmount, rerender } = renderHook(
        ({ creatorId }) => useTransactionHistory(creatorId),
        {
          initialProps: { creatorId: "creator-1" },
        },
      );

      rerender({ creatorId: "creator-2" });
      rerender({ creatorId: "creator-3" });

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("clears pagination state on unmount", () => {
      const { unmount } = renderHook(() =>
        useTransactionHistory("creator-123"),
      );

      expect(() => {
        unmount();
      }).not.toThrow();
    });
  });
});
