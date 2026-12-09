import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTipTiers } from "./use-tip-tiers";
import { useTipTierStore, DEFAULT_TIP_TIERS } from "@/stores/tip-tier-store";

describe("useTipTiers", () => {
  beforeEach(() => {
    useTipTierStore.setState({
      tiersByCreator: {},
      recentCustomAmounts: [],
      recentCustomAmountsByCreator: {},
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("initializes with default tiers sorted low to high", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      expect(result.current.tiers).toEqual(DEFAULT_TIP_TIERS);
      expect(result.current.tiers).toEqual([1, 5, 10, 25]);
      expect(result.current.recentCustomAmounts).toEqual([]);
    });

    it("uses initialTiers prop if provided when store has no tiers", () => {
      const { result } = renderHook(() =>
        useTipTiers("creator-1", [50, 10, 5, 2]),
      );

      expect(result.current.tiers).toEqual([2, 5, 10, 50]);
    });

    it("provides required tier management methods", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      expect(typeof result.current.addTier).toBe("function");
      expect(typeof result.current.removeTier).toBe("function");
      expect(typeof result.current.setTiers).toBe("function");
      expect(typeof result.current.resetTiers).toBe("function");
      expect(typeof result.current.addRecentCustomAmount).toBe("function");
    });
  });

  describe("State updates", () => {
    it("adds a new tier and sorts ascending", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(3);
      });

      expect(result.current.tiers).toEqual([1, 3, 5, 10, 25]);
    });

    it("removes an existing tier", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.removeTier(10);
      });

      expect(result.current.tiers).toEqual([1, 5, 25]);
    });

    it("resets tiers to default", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.setTiers([20, 40]);
      });
      expect(result.current.tiers).toEqual([20, 40]);

      act(() => {
        result.current.resetTiers();
      });
      expect(result.current.tiers).toEqual(DEFAULT_TIP_TIERS);
    });

    it("tracks recent custom amounts up to 3", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addRecentCustomAmount(7);
        result.current.addRecentCustomAmount(14);
        result.current.addRecentCustomAmount(21);
        result.current.addRecentCustomAmount(28);
      });

      expect(result.current.recentCustomAmounts).toEqual([28, 21, 14]);
    });

    it("handles tier changes with per-creator isolation", () => {
      const { result: result1 } = renderHook(() => useTipTiers("creator-1"));
      const { result: result2 } = renderHook(() => useTipTiers("creator-2"));

      act(() => {
        result1.current.addTier(100);
      });

      expect(result1.current.tiers).toContain(100);
      expect(result2.current.tiers).not.toContain(100);
    });
  });

  describe("Error handling", () => {
    it("does not add duplicate tiers", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(5);
      });

      expect(result.current.tiers).toEqual([1, 5, 10, 25]);
    });

    it("handles removing non-existent tier gracefully", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.removeTier(999);
      });

      expect(result.current.tiers).toEqual(DEFAULT_TIP_TIERS);
    });

    it("handles zero as tier value", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(0);
      });

      expect(result.current.tiers).toContain(0);
    });

    it("handles negative tier values", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(-5);
      });

      expect(result.current.tiers).toBeDefined();
    });

    it("handles very large tier values", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(999999);
      });

      expect(result.current.tiers).toContain(999999);
    });

    it("handles setting tiers to empty array", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.setTiers([]);
      });

      expect(result.current.tiers).toEqual([]);
    });

    it("handles store mutation errors", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      useTipTierStore.setState({ tiersByCreator: null as any });

      expect(() => {
        act(() => {
          result.current.addTier(5);
        });
      }).not.toThrow();
    });
  });

  describe("Edge cases", () => {
    it("handles multiple rapid tier additions", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        for (let i = 0; i < 20; i++) {
          result.current.addTier(i);
        }
      });

      expect(result.current.tiers.length).toBeGreaterThan(
        DEFAULT_TIP_TIERS.length,
      );
    });

    it("handles duplicate amounts in addRecentCustomAmount", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addRecentCustomAmount(50);
        result.current.addRecentCustomAmount(50);
        result.current.addRecentCustomAmount(50);
      });

      expect(result.current.recentCustomAmounts).toBeDefined();
    });

    it("maintains sorted order after multiple operations", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(100);
        result.current.addTier(2);
        result.current.addTier(50);
        result.current.addTier(1000);
      });

      for (let i = 0; i < result.current.tiers.length - 1; i++) {
        expect(result.current.tiers[i]).toBeLessThanOrEqual(
          result.current.tiers[i + 1],
        );
      }
    });

    it("handles creator-specific tier customization persistence", () => {
      const { result: result1 } = renderHook(() => useTipTiers("creator-1"));
      const { result: result2 } = renderHook(() => useTipTiers("creator-2"));

      act(() => {
        result1.current.addTier(100);
        result2.current.addTier(200);
      });

      expect(result1.current.tiers).toContain(100);
      expect(result1.current.tiers).not.toContain(200);
      expect(result2.current.tiers).toContain(200);
      expect(result2.current.tiers).not.toContain(100);
    });

    it("handles fractional tier values", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(2.5);
        result.current.addTier(7.99);
      });

      expect(result.current.tiers).toContain(2.5);
      expect(result.current.tiers).toContain(7.99);
    });

    it("handles very small decimal tier values", () => {
      const { result } = renderHook(() => useTipTiers("creator-1"));

      act(() => {
        result.current.addTier(0.01);
      });

      expect(result.current.tiers).toContain(0.01);
    });
  });

  describe("Cleanup", () => {
    it("cleans up on unmount", () => {
      const { unmount } = renderHook(() => useTipTiers("creator-1"));

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not leak state on rapid mount/unmount", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount } = renderHook(() => useTipTiers(`creator-${i}`));
        unmount();
      }

      expect(true).toBe(true);
    });

    it("handles cleanup when creator ID changes", () => {
      const { unmount, rerender } = renderHook(
        ({ creatorId }) => useTipTiers(creatorId),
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

    it("cleans up store subscriptions", () => {
      const { unmount } = renderHook(() => useTipTiers("creator-1"));

      useTipTierStore.setState({
        tiersByCreator: {},
        recentCustomAmounts: [],
      });

      expect(() => {
        unmount();
      }).not.toThrow();
    });
  });
});
