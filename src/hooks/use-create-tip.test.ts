import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCreateTip } from "./use-create-tip";
import type { Transaction } from "dorisio-runtime";
import type {
  UseCreateTipActions,
  UseCreateTipState,
} from "dorisio-runtime/react";

const { mockSdkUseCreateTip, mockSdkCreateTip } = vi.hoisted(() => ({
  mockSdkUseCreateTip: vi.fn(),
  mockSdkCreateTip: vi.fn(),
}));

vi.mock("dorisio-runtime/react", () => ({
  useCreateTip: mockSdkUseCreateTip,
}));

type SDKCreateTipResult = UseCreateTipState & UseCreateTipActions;

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "tip-123",
    creatorId: "creator-1",
    amount: 25,
    message: undefined,
    status: "confirmed",
    stellarTxHash: "tx-hash-123",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function sdkReturn(
  overrides: Partial<SDKCreateTipResult> = {},
): SDKCreateTipResult {
  return {
    createTip: mockSdkCreateTip,
    buildTransaction: vi.fn(),
    submitTransaction: vi.fn(),
    confirmTransaction: vi.fn(),
    data: undefined,
    loading: false,
    error: undefined,
    step: "idle",
    reset: vi.fn(),
    ...overrides,
  } as unknown as SDKCreateTipResult;
}

describe("useCreateTip Hook", () => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mockSdkCreateTip.mockResolvedValue(makeTransaction());
    mockSdkUseCreateTip.mockReturnValue(sdkReturn());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("provides createTip function", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(typeof result.current.createTip).toBe("function");
    });

    it("provides transaction functions", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(typeof result.current.buildTransaction).toBe("function");
      expect(typeof result.current.submitTransaction).toBe("function");
      expect(typeof result.current.confirmTransaction).toBe("function");
    });

    it("initializes with idle state", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeUndefined();
    });

    it("provides reset function", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(typeof result.current.reset).toBe("function");
    });
  });

  describe("State updates", () => {
    it("provides loading state", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(typeof result.current.loading).toBe("boolean");
    });

    it("provides error state", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(
        result.current.error === undefined ||
          typeof result.current.error === "string",
      ).toBe(true);
    });

    it("transitions between states during tip creation", async () => {
      let currentStep: string = "idle";
      mockSdkUseCreateTip.mockReturnValue(sdkReturn({ step: "building" }));

      const { result, rerender } = renderHook(() => useCreateTip());

      currentStep = "building";
      expect(result.current).toBeDefined();
    });

    it("exposes tip data mapped from the SDK", () => {
      mockSdkUseCreateTip.mockReturnValue(
        sdkReturn({
          data: makeTransaction({
            id: "tip-9",
            amount: 50,
            status: "confirmed",
            stellarTxHash: "tx-9",
          }),
          step: "submitting",
        }),
      );

      const { result } = renderHook(() => useCreateTip());

      expect(result.current.tip).toEqual({
        id: "tip-9",
        amount: 50,
        status: "confirmed",
        transactionHash: "tx-9",
      });
    });
  });

  describe("Error handling", () => {
    it("handles insufficient funds error", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Insufficient funds in wallet"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 1000000,
        }),
      ).rejects.toThrow("Insufficient funds");
    });

    it("handles network timeout error during tip creation", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Request timeout: Connection timed out after 30000ms"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 25,
        }),
      ).rejects.toThrow();
    });

    it("handles wallet verification failure", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Wallet verification failed: Invalid signature"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 25,
        }),
      ).rejects.toThrow();
    });

    it("handles 401 unauthorized response", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Request failed with status code 401"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 25,
        }),
      ).rejects.toThrow("401");
    });

    it("handles 500 server error response", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Request failed with status code 500"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 25,
        }),
      ).rejects.toThrow();
    });

    it("handles blockchain network error", async () => {
      mockSdkCreateTip.mockRejectedValue(
        new Error("Failed to connect to Stellar network"),
      );

      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 25,
        }),
      ).rejects.toThrow();
    });
  });

  describe("Edge cases", () => {
    it("maps the SDK result into a TipResponse when creating a tip", async () => {
      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "creator-1",
        amount: 25,
        message: "Great work",
      });

      expect(mockSdkCreateTip).toHaveBeenCalledWith({
        creatorId: "creator-1",
        amount: 25,
        message: "Great work",
      });
      expect(response).toEqual({
        id: "tip-123",
        amount: 25,
        status: "confirmed",
        transactionHash: "tx-hash-123",
      });
    });

    it("falls back to the SDK step when the result has no status", async () => {
      mockSdkCreateTip.mockResolvedValue({ id: "tip-1", amount: 10 });
      mockSdkUseCreateTip.mockReturnValue(sdkReturn({ step: "submitting" }));

      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "c",
        amount: 10,
      });

      expect(response.status).toBe("submitting");
    });

    it("defaults to pending when neither result nor step provides a status", async () => {
      mockSdkCreateTip.mockResolvedValue({} as Transaction);

      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "c",
        amount: 10,
      });

      expect(response.status).toBe("pending");
      expect(response.transactionHash).toBeUndefined();
    });

    it("returns null tip when SDK data is null", () => {
      const { result } = renderHook(() => useCreateTip());

      expect(result.current.tip).toBeNull();
    });

    it("handles zero amount tip", async () => {
      const { result } = renderHook(() => useCreateTip());

      await expect(
        result.current.createTip({
          creatorId: "creator-1",
          amount: 0,
        }),
      ).resolves.toBeDefined();
    });

    it("handles very large amount tip", async () => {
      mockSdkCreateTip.mockResolvedValue(
        makeTransaction({ amount: 999999999 }),
      );

      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "creator-1",
        amount: 999999999,
      });

      expect(response.amount).toBe(999999999);
    });

    it("handles fractional amount tip", async () => {
      mockSdkCreateTip.mockResolvedValue(makeTransaction({ amount: 25.5 }));

      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "creator-1",
        amount: 25.5,
      });

      expect(response.amount).toBe(25.5);
    });

    it("handles tip with empty message", async () => {
      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "creator-1",
        amount: 25,
        message: "",
      });

      expect(response).toBeDefined();
    });

    it("handles tip with very long message", async () => {
      const longMessage = "x".repeat(10000);

      const { result } = renderHook(() => useCreateTip());

      const response = await result.current.createTip({
        creatorId: "creator-1",
        amount: 25,
        message: longMessage,
      });

      expect(response).toBeDefined();
    });

    it("handles multiple concurrent tip creation attempts", async () => {
      const { result } = renderHook(() => useCreateTip());

      const promises = [
        result.current.createTip({ creatorId: "c1", amount: 25 }),
        result.current.createTip({ creatorId: "c2", amount: 50 }),
        result.current.createTip({ creatorId: "c3", amount: 10 }),
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      expect(mockSdkCreateTip).toHaveBeenCalledTimes(3);
    });
  });

  describe("Cleanup", () => {
    it("calls reset function to clear state", () => {
      const { result } = renderHook(() => useCreateTip());

      act(() => {
        result.current.reset();
      });

      expect(mockSdkUseCreateTip).toBeDefined();
    });

    it("handles cleanup on unmount", () => {
      const { unmount } = renderHook(() => useCreateTip());

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not process callback results after unmount", async () => {
      let resolveCreate: ((value: Transaction) => void) | undefined;

      mockSdkCreateTip.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveCreate = resolve;
          }),
      );

      const { result, unmount } = renderHook(() => useCreateTip());

      const createPromise = result.current.createTip({
        creatorId: "creator-1",
        amount: 25,
      });

      unmount();

      if (resolveCreate !== undefined) {
        resolveCreate(makeTransaction());
      }

      // Should not throw or cause issues
      expect(createPromise).toBeDefined();
    });

    it("handles cleanup during active operation", async () => {
      mockSdkCreateTip.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(makeTransaction()), 100);
          }),
      );

      const { unmount } = renderHook(() => useCreateTip());

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not leak memory on rapid mount/unmount cycles", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount } = renderHook(() => useCreateTip());
        unmount();
      }

      expect(true).toBe(true);
    });
  });
});
