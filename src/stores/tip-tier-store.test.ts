import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  useTipTierStore,
  DEFAULT_TIP_TIERS,
  MAX_RECENT_CUSTOM_AMOUNTS,
} from "./tip-tier-store";

describe("useTipTierStore", () => {
  beforeEach(() => {
    vi.resetModules();
    useTipTierStore.setState({
      tiersByCreator: {},
      recentCustomAmounts: [],
      recentCustomAmountsByCreator: {},
    });
    localStorage.clear();
  });

  describe("Initial state verification", () => {
    it("starts with empty tiers and no custom amounts", () => {
      const state = useTipTierStore.getState();
      expect(state.tiersByCreator).toEqual({});
      expect(state.recentCustomAmounts).toEqual([]);
      expect(state.recentCustomAmountsByCreator).toEqual({});
    });
  });

  describe("Default and custom tier retrieval", () => {
    it("returns default tiers when no creator tiers are set", () => {
      const tiers = useTipTierStore.getState().getTipTiers("creator-1");
      expect(tiers).toEqual(DEFAULT_TIP_TIERS);
      expect(tiers).toEqual([1, 5, 10, 25]);
    });

    it("falls back to initialTiers sorted low to high when provided", () => {
      const tiers = useTipTierStore
        .getState()
        .getTipTiers("creator-1", [20, 5, 50, 2]);
      expect(tiers).toEqual([2, 5, 20, 50]);
    });

    it("stores and retrieves custom tiers per creator sorted low to high", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [15, 3, 50, 10]);
      useTipTierStore.getState().setTipTiers("creator-2", [100, 25, 50]);

      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        3, 10, 15, 50,
      ]);
      expect(useTipTierStore.getState().getTipTiers("creator-2")).toEqual([
        25, 50, 100,
      ]);
    });

    it("deduplicates and filters out non-positive or invalid amounts", () => {
      useTipTierStore
        .getState()
        .setTipTiers("creator-1", [5, 0, -10, 5, 25, NaN, 10]);
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        5, 10, 25,
      ]);
    });

    it("handles single tier correctly", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [50]);
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([50]);
    });

    it("handles empty tier array by reverting to defaults", () => {
      useTipTierStore.getState().setTipTiers("creator-1", []);
      const tiers = useTipTierStore.getState().getTipTiers("creator-1");
      expect(tiers.length).toBeGreaterThan(0);
    });
  });

  describe("Tier reset functionality", () => {
    it("resets custom tiers back to default", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [2, 4, 6]);
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        2, 4, 6,
      ]);

      useTipTierStore.getState().resetTipTiers("creator-1");
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual(
        DEFAULT_TIP_TIERS,
      );
    });

    it("does not affect other creators when resetting", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [2, 4, 6]);
      useTipTierStore.getState().setTipTiers("creator-2", [100, 200]);

      useTipTierStore.getState().resetTipTiers("creator-1");

      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual(
        DEFAULT_TIP_TIERS,
      );
      expect(useTipTierStore.getState().getTipTiers("creator-2")).toEqual([
        100, 200,
      ]);
    });
  });

  describe("Recent custom amounts - global and per-creator", () => {
    it("stores up to MAX_RECENT_CUSTOM_AMOUNTS (3) custom amounts", () => {
      const { addRecentCustomAmount, getRecentCustomAmounts } =
        useTipTierStore.getState();

      addRecentCustomAmount(7);
      addRecentCustomAmount(12);
      addRecentCustomAmount(18);
      addRecentCustomAmount(22);

      const recent = getRecentCustomAmounts();
      expect(recent).toHaveLength(MAX_RECENT_CUSTOM_AMOUNTS);
      expect(recent).toEqual([22, 18, 12]);
    });

    it("moves existing amount to the front if reused", () => {
      const { addRecentCustomAmount, getRecentCustomAmounts } =
        useTipTierStore.getState();

      addRecentCustomAmount(10);
      addRecentCustomAmount(20);
      addRecentCustomAmount(30);
      addRecentCustomAmount(10);

      expect(getRecentCustomAmounts()).toEqual([10, 30, 20]);
    });

    it("tracks recent custom amounts per creator while syncing to global", () => {
      const { addRecentCustomAmount, getRecentCustomAmounts } =
        useTipTierStore.getState();

      addRecentCustomAmount(15, "creator-1");
      addRecentCustomAmount(45, "creator-2");

      expect(getRecentCustomAmounts("creator-1")).toEqual([15]);
      expect(getRecentCustomAmounts("creator-2")).toEqual([45]);
      expect(getRecentCustomAmounts()).toEqual([45, 15]);
    });

    it("ignores zero or negative custom amounts", () => {
      const { addRecentCustomAmount, getRecentCustomAmounts } =
        useTipTierStore.getState();

      addRecentCustomAmount(0);
      addRecentCustomAmount(-5);
      expect(getRecentCustomAmounts()).toEqual([]);
    });

    it("handles NaN and invalid amounts gracefully", () => {
      const { addRecentCustomAmount, getRecentCustomAmounts } =
        useTipTierStore.getState();

      addRecentCustomAmount(NaN);
      addRecentCustomAmount(undefined as any);
      addRecentCustomAmount(null as any);

      expect(getRecentCustomAmounts()).toEqual([]);
    });

    it("clears recent custom amounts globally", () => {
      const {
        addRecentCustomAmount,
        clearRecentCustomAmounts,
        getRecentCustomAmounts,
      } = useTipTierStore.getState();

      addRecentCustomAmount(15, "creator-1");
      addRecentCustomAmount(25);

      clearRecentCustomAmounts();
      expect(getRecentCustomAmounts()).toEqual([]);
      expect(getRecentCustomAmounts("creator-1")).toEqual([]);
    });

    it("clears recent custom amounts per creator", () => {
      const {
        addRecentCustomAmount,
        clearRecentCustomAmounts,
        getRecentCustomAmounts,
      } = useTipTierStore.getState();

      addRecentCustomAmount(15, "creator-1");
      addRecentCustomAmount(25, "creator-2");

      clearRecentCustomAmounts("creator-1");

      // After clearing per-creator amounts, falls back to global list
      expect(getRecentCustomAmounts("creator-1")).toEqual(
        getRecentCustomAmounts(),
      );
      expect(getRecentCustomAmounts("creator-2")).toEqual([25]);
    });
  });

  describe("Concurrent updates and edge cases", () => {
    it("handles concurrent tier updates correctly", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [1, 2, 3]);
      useTipTierStore.getState().setTipTiers("creator-1", [4, 5, 6]);

      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        4, 5, 6,
      ]);
    });

    it("maintains per-creator tier independence during concurrent updates", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [1, 2, 3]);
      useTipTierStore.getState().setTipTiers("creator-2", [100, 200, 300]);
      useTipTierStore.getState().setTipTiers("creator-1", [10, 20, 30]);

      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        10, 20, 30,
      ]);
      expect(useTipTierStore.getState().getTipTiers("creator-2")).toEqual([
        100, 200, 300,
      ]);
    });

    it("handles extremely large tier values", () => {
      useTipTierStore
        .getState()
        .setTipTiers("creator-1", [1000000, 500000, 2000000]);
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        500000, 1000000, 2000000,
      ]);
    });

    it("handles decimal values in tiers", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [1.5, 2.5, 0.5]);
      expect(useTipTierStore.getState().getTipTiers("creator-1")).toEqual([
        0.5, 1.5, 2.5,
      ]);
    });
  });

  describe("Subscriber notifications", () => {
    it("notifies subscribers on tier changes", () => {
      const listener = vi.fn();
      const unsubscribe = useTipTierStore.subscribe((state) => {
        listener(state);
      });

      useTipTierStore.getState().setTipTiers("creator-1", [5, 10, 20]);

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it("notifies subscribers on custom amount changes", () => {
      const listener = vi.fn();
      const unsubscribe = useTipTierStore.subscribe((state) => {
        listener(state);
      });

      useTipTierStore.getState().addRecentCustomAmount(25);

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it("unsubscribes correctly from state changes", () => {
      const listener = vi.fn();
      const unsubscribe = useTipTierStore.subscribe((state) => {
        listener(state);
      });

      useTipTierStore.getState().setTipTiers("creator-1", [5, 10, 20]);
      const callCountBeforeUnsubscribe = listener.mock.calls.length;

      unsubscribe();

      useTipTierStore.getState().addRecentCustomAmount(50);

      expect(listener.mock.calls.length).toBe(callCountBeforeUnsubscribe);
    });
  });

  describe("Cleanup and teardown", () => {
    it("clears all state between tests", () => {
      useTipTierStore.getState().setTipTiers("creator-1", [2, 4, 6]);
      useTipTierStore.getState().addRecentCustomAmount(15);

      // Reset
      useTipTierStore.setState({
        tiersByCreator: {},
        recentCustomAmounts: [],
        recentCustomAmountsByCreator: {},
      });

      expect(useTipTierStore.getState().tiersByCreator).toEqual({});
      expect(useTipTierStore.getState().recentCustomAmounts).toEqual([]);
    });
  });
});
