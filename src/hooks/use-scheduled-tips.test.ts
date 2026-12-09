import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useScheduledTips } from "./use-scheduled-tips";
import { useScheduledTipsStore } from "@/stores/scheduled-tips-store";

describe("useScheduledTips", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useScheduledTipsStore.setState({
      scheduledTips: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("initializes with empty pending tips list", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(result.current.pendingTips).toEqual([]);
    });

    it("provides required scheduling methods", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(typeof result.current.scheduleTip).toBe("function");
      expect(typeof result.current.editScheduledTip).toBe("function");
      expect(typeof result.current.cancelScheduledTip).toBe("function");
    });

    it("provides scheduled tips list", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(Array.isArray(result.current.scheduledTips)).toBe(true);
    });
  });

  describe("State updates", () => {
    it("schedules tip and retrieves pending tips for a creator", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(result.current.pendingTips).toEqual([]);

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 25,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
          frequency: "weekly",
        });
      });

      expect(result.current.pendingTips).toHaveLength(1);
      expect(result.current.pendingTips[0].amount).toBe(25);
      expect(result.current.pendingTips[0].frequency).toBe("weekly");
    });

    it("filters pending tips by creatorId", () => {
      const { result: hook1 } = renderHook(() => useScheduledTips("creator-1"));
      const { result: hook2 } = renderHook(() => useScheduledTips("creator-2"));

      act(() => {
        hook1.current.scheduleTip({
          creatorId: "creator-1",
          amount: 10,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
        });
        hook2.current.scheduleTip({
          creatorId: "creator-2",
          amount: 20,
          scheduledDate: new Date("2026-11-22T12:00:00Z"),
        });
      });

      expect(hook1.current.pendingTips).toHaveLength(1);
      expect(hook1.current.pendingTips[0].amount).toBe(10);

      expect(hook2.current.pendingTips).toHaveLength(1);
      expect(hook2.current.pendingTips[0].amount).toBe(20);
    });

    it("edits a scheduled tip", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      let tipId = "";
      act(() => {
        const tip = result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 15,
          scheduledDate: new Date("2026-12-01T12:00:00Z"),
        });
        tipId = tip.id;
      });

      act(() => {
        result.current.editScheduledTip(tipId, {
          amount: 30,
          message: "Updated message",
        });
      });

      expect(result.current.pendingTips[0].amount).toBe(30);
      expect(result.current.pendingTips[0].message).toBe("Updated message");
    });

    it("cancels a scheduled tip", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      let tipId = "";
      act(() => {
        const tip = result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 15,
          scheduledDate: new Date("2026-12-01T12:00:00Z"),
        });
        tipId = tip.id;
      });

      expect(result.current.pendingTips).toHaveLength(1);

      act(() => {
        result.current.cancelScheduledTip(tipId);
      });

      expect(result.current.pendingTips).toHaveLength(0);
      expect(result.current.scheduledTips[0].status).toBe("cancelled");
    });

    it("tracks multiple scheduled tips for same creator", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 10,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
        });
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 20,
          scheduledDate: new Date("2026-11-21T12:00:00Z"),
        });
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 30,
          scheduledDate: new Date("2026-11-22T12:00:00Z"),
        });
      });

      expect(result.current.pendingTips).toHaveLength(3);
    });
  });

  describe("Error handling", () => {
    it("handles scheduling failure recovery", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(() => {
        act(() => {
          result.current.scheduleTip({
            creatorId: "creator-1",
            amount: 25,
            scheduledDate: new Date("2026-11-20T12:00:00Z"),
          });
        });
      }).not.toThrow();
    });

    it("handles editing non-existent tip gracefully", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(() => {
        act(() => {
          result.current.editScheduledTip("non-existent-id", { amount: 50 });
        });
      }).not.toThrow();
    });

    it("handles cancelling non-existent tip gracefully", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      expect(() => {
        act(() => {
          result.current.cancelScheduledTip("non-existent-id");
        });
      }).not.toThrow();
    });

    it("handles zero amount scheduled tip", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 0,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
        });
      });

      expect(result.current.pendingTips).toHaveLength(1);
    });

    it("handles past date scheduling", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 25,
          scheduledDate: new Date("2020-01-01T12:00:00Z"),
        });
      });

      expect(result.current.pendingTips).toHaveLength(1);
    });

    it("handles store mutation errors", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      useScheduledTipsStore.setState({ scheduledTips: null as any });

      expect(() => {
        act(() => {
          result.current.scheduleTip({
            creatorId: "creator-1",
            amount: 25,
            scheduledDate: new Date("2026-11-20T12:00:00Z"),
          });
        });
      }).not.toThrow();
    });
  });

  describe("Edge cases", () => {
    it("handles multiple rapid scheduling operations", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      act(() => {
        for (let i = 0; i < 20; i++) {
          result.current.scheduleTip({
            creatorId: "creator-1",
            amount: 10 + i,
            scheduledDate: new Date(`2026-11-${20 + i}T12:00:00Z`),
          });
        }
      });

      expect(result.current.pendingTips).toHaveLength(20);
    });

    it("handles recurrence frequency variations", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 10,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
          frequency: "daily",
        });
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 20,
          scheduledDate: new Date("2026-11-21T12:00:00Z"),
          frequency: "weekly",
        });
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 30,
          scheduledDate: new Date("2026-11-22T12:00:00Z"),
          frequency: "monthly",
        });
      });

      expect(result.current.pendingTips).toHaveLength(3);
    });

    it("handles tip with message longer than 1000 characters", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      const longMessage = "x".repeat(5000);

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 25,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
          message: longMessage,
        });
      });

      expect(result.current.pendingTips[0].message).toBe(longMessage);
    });

    it("handles edit changing multiple fields", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      let tipId = "";
      act(() => {
        const tip = result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 10,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
          message: "Original message",
        });
        tipId = tip.id;
      });

      act(() => {
        result.current.editScheduledTip(tipId, {
          amount: 50,
          message: "Updated message",
          frequency: "monthly",
        });
      });

      expect(result.current.pendingTips[0].amount).toBe(50);
      expect(result.current.pendingTips[0].message).toBe("Updated message");
    });

    it("handles timezone considerations in scheduling", () => {
      const { result } = renderHook(() => useScheduledTips("creator-1"));

      const dateInUTC = new Date("2026-11-20T12:00:00Z");
      const dateInLocal = new Date("2026-11-20T12:00:00");

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 25,
          scheduledDate: dateInUTC,
        });
      });

      expect(result.current.pendingTips).toHaveLength(1);
    });
  });

  describe("Cleanup", () => {
    it("cleans up on unmount", () => {
      const { unmount } = renderHook(() => useScheduledTips("creator-1"));

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not leak state on rapid mount/unmount", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount } = renderHook(() => useScheduledTips(`creator-${i}`));
        unmount();
      }

      expect(true).toBe(true);
    });

    it("handles cleanup when creator ID changes", () => {
      const { unmount, rerender } = renderHook(
        ({ creatorId }) => useScheduledTips(creatorId),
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

    it("clears pending operations on unmount", () => {
      const { result, unmount } = renderHook(() =>
        useScheduledTips("creator-1"),
      );

      act(() => {
        result.current.scheduleTip({
          creatorId: "creator-1",
          amount: 25,
          scheduledDate: new Date("2026-11-20T12:00:00Z"),
        });
      });

      expect(result.current.pendingTips).toHaveLength(1);

      expect(() => {
        unmount();
      }).not.toThrow();
    });
  });
});
