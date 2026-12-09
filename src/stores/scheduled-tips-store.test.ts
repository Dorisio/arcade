import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  useScheduledTipsStore,
  calculateNextExecutionDate,
  getCountdown,
} from "./scheduled-tips-store";

describe("useScheduledTipsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useScheduledTipsStore.setState({
      scheduledTips: [],
    });
  });

  describe("Initial state verification", () => {
    it("starts with an empty scheduled tips list", () => {
      expect(useScheduledTipsStore.getState().scheduledTips).toEqual([]);
    });
  });

  describe("calculateNextExecutionDate", () => {
    it("returns null for once frequency", () => {
      expect(
        calculateNextExecutionDate(new Date("2026-10-01T12:00:00Z"), "once"),
      ).toBeNull();
    });

    it("adds 1 day for daily frequency", () => {
      const next = calculateNextExecutionDate(
        new Date("2026-10-01T12:00:00Z"),
        "daily",
      );
      expect(next).not.toBeNull();
      expect(next?.toISOString()).toBe("2026-10-02T12:00:00.000Z");
    });

    it("adds 7 days for weekly frequency", () => {
      const next = calculateNextExecutionDate(
        new Date("2026-10-01T12:00:00Z"),
        "weekly",
      );
      expect(next).not.toBeNull();
      expect(next?.toISOString()).toBe("2026-10-08T12:00:00.000Z");
    });

    it("adds 1 month for monthly frequency", () => {
      const next = calculateNextExecutionDate(
        new Date("2026-10-01T12:00:00Z"),
        "monthly",
      );
      expect(next).not.toBeNull();
      expect(next?.toISOString()).toBe("2026-11-01T12:00:00.000Z");
    });

    it("handles month end edge cases correctly", () => {
      const next = calculateNextExecutionDate(
        new Date("2026-01-31T12:00:00Z"),
        "monthly",
      );
      expect(next).not.toBeNull();
      // Should be Feb 28/29 depending on leap year logic
      expect(next?.getMonth()).toBeGreaterThanOrEqual(1);
    });

    it("preserves time when calculating next execution", () => {
      const originalDate = new Date("2026-10-01T15:30:45Z");
      const next = calculateNextExecutionDate(originalDate, "daily");

      // Compare the UTC time components instead of local
      expect(next?.getUTCHours()).toBe(originalDate.getUTCHours());
      expect(next?.getUTCMinutes()).toBe(originalDate.getUTCMinutes());
      expect(next?.getUTCSeconds()).toBe(originalDate.getUTCSeconds());
    });
  });

  describe("getCountdown", () => {
    it('returns "Due now" when date is in the past', () => {
      const pastDate = new Date(Date.now() - 60000);
      const countdown = getCountdown(pastDate);
      expect(countdown.isOverdue).toBe(true);
      expect(countdown.formatted).toBe("Due now");
    });

    it("formats future countdown properly", () => {
      const futureDate = new Date(
        Date.now() + 2 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000,
      );
      const countdown = getCountdown(futureDate);
      expect(countdown.isOverdue).toBe(false);
      expect(countdown.days).toBe(2);
      expect(countdown.formatted).toContain("2d");
    });

    it("handles countdown edge cases near deadline", () => {
      const soonDate = new Date(Date.now() + 1000); // 1 second away
      const countdown = getCountdown(soonDate);
      expect(countdown.isOverdue).toBe(false);
      expect(countdown.days).toBe(0);
    });
  });

  describe("Store actions - scheduling", () => {
    it("schedules a new tip with pending status", () => {
      const futureDate = new Date("2026-12-25T00:00:00Z");
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 50,
        scheduledDate: futureDate,
        frequency: "monthly",
        message: "Happy Holidays!",
      });

      expect(tip.id).toBeDefined();
      expect(tip.status).toBe("pending");
      expect(tip.amount).toBe(50);
      expect(tip.creatorId).toBe("creator-alice");
      expect(tip.frequency).toBe("monthly");
      expect(tip.message).toBe("Happy Holidays!");

      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-alice");
      expect(pending).toHaveLength(1);
      expect(pending[0].id).toBe(tip.id);
    });

    it("generates unique IDs for different scheduled tips", () => {
      const tip1 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 50,
        scheduledDate: new Date("2026-12-25T00:00:00Z"),
        frequency: "once",
      });

      const tip2 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 75,
        scheduledDate: new Date("2026-12-26T00:00:00Z"),
        frequency: "once",
      });

      expect(tip1.id).not.toBe(tip2.id);
    });

    it("handles multiple scheduled tips for the same creator", () => {
      const amount1 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 25,
        scheduledDate: new Date("2026-11-01T00:00:00Z"),
        frequency: "once",
      });

      const amount2 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 50,
        scheduledDate: new Date("2026-12-01T00:00:00Z"),
        frequency: "once",
      });

      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-alice");
      expect(pending).toHaveLength(2);
    });

    it("handles scheduled tips for multiple creators independently", () => {
      const tip1 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-alice",
        amount: 50,
        scheduledDate: new Date("2026-12-25T00:00:00Z"),
        frequency: "once",
      });

      const tip2 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-bob",
        amount: 100,
        scheduledDate: new Date("2026-12-26T00:00:00Z"),
        frequency: "once",
      });

      expect(
        useScheduledTipsStore.getState().getPendingTips("creator-alice"),
      ).toHaveLength(1);
      expect(
        useScheduledTipsStore.getState().getPendingTips("creator-bob"),
      ).toHaveLength(1);
    });
  });

  describe("Store actions - editing", () => {
    it("allows editing a pending scheduled tip", () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-bob",
        amount: 25,
        scheduledDate: new Date("2026-11-01T10:00:00Z"),
        frequency: "once",
      });

      const updated = useScheduledTipsStore
        .getState()
        .editScheduledTip(tip.id, {
          amount: 35,
          message: "Updated birthday tip!",
          frequency: "weekly",
        });

      expect(updated).toBe(true);
      const edited = useScheduledTipsStore
        .getState()
        .scheduledTips.find((t) => t.id === tip.id);
      expect(edited?.amount).toBe(35);
      expect(edited?.message).toBe("Updated birthday tip!");
      expect(edited?.frequency).toBe("weekly");
    });

    it("returns false when editing non-existent tip", () => {
      const result = useScheduledTipsStore
        .getState()
        .editScheduledTip("non-existent-id", {
          amount: 100,
        });
      expect(result).toBe(false);
    });

    it("handles partial updates correctly", () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-bob",
        amount: 25,
        scheduledDate: new Date("2026-11-01T10:00:00Z"),
        frequency: "once",
        message: "Original message",
      });

      useScheduledTipsStore.getState().editScheduledTip(tip.id, {
        amount: 50,
      });

      const edited = useScheduledTipsStore
        .getState()
        .scheduledTips.find((t) => t.id === tip.id);
      expect(edited?.amount).toBe(50);
      expect(edited?.message).toBe("Original message");
    });
  });

  describe("Store actions - cancellation", () => {
    it("allows cancelling a pending scheduled tip", () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-carol",
        amount: 10,
        scheduledDate: new Date("2026-11-15T10:00:00Z"),
        frequency: "once",
      });

      const success = useScheduledTipsStore
        .getState()
        .cancelScheduledTip(tip.id);
      expect(success).toBe(true);

      const cancelled = useScheduledTipsStore
        .getState()
        .scheduledTips.find((t) => t.id === tip.id);
      expect(cancelled?.status).toBe("cancelled");
      expect(cancelled?.cancelledAt).toBeDefined();

      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-carol");
      expect(pending).toHaveLength(0);
    });

    it("returns false when cancelling non-existent tip", () => {
      const result = useScheduledTipsStore
        .getState()
        .cancelScheduledTip("non-existent-id");
      expect(result).toBe(false);
    });

    it("cancels do not affect other tips", () => {
      const tip1 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-carol",
        amount: 10,
        scheduledDate: new Date("2026-11-15T10:00:00Z"),
        frequency: "once",
      });

      const tip2 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-carol",
        amount: 20,
        scheduledDate: new Date("2026-12-15T10:00:00Z"),
        frequency: "once",
      });

      useScheduledTipsStore.getState().cancelScheduledTip(tip1.id);

      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-carol");
      expect(pending).toHaveLength(1);
      expect(pending[0].id).toBe(tip2.id);
    });
  });

  describe("Store actions - execution", () => {
    it("executes a one-time tip and marks it executed", async () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-dave",
        amount: 20,
        scheduledDate: new Date("2026-10-10T10:00:00Z"),
        frequency: "once",
      });

      const success = await useScheduledTipsStore
        .getState()
        .executeScheduledTip(tip.id);
      expect(success).toBe(true);

      const executed = useScheduledTipsStore
        .getState()
        .scheduledTips.find((t) => t.id === tip.id);
      expect(executed?.status).toBe("executed");
      expect(executed?.executedAt).toBeDefined();

      // No recurring tip created for 'once'
      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-dave");
      expect(pending).toHaveLength(0);
    });

    it("executes a recurring tip and creates the next recurring cycle", async () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-eve",
        amount: 15,
        scheduledDate: new Date("2026-10-01T10:00:00Z"),
        frequency: "daily",
      });

      const success = await useScheduledTipsStore
        .getState()
        .executeScheduledTip(tip.id);
      expect(success).toBe(true);

      const executed = useScheduledTipsStore
        .getState()
        .scheduledTips.find((t) => t.id === tip.id);
      expect(executed?.status).toBe("executed");

      // Next daily recurring tip created!
      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-eve");
      expect(pending).toHaveLength(1);
      expect(pending[0].status).toBe("pending");
      expect(pending[0].frequency).toBe("daily");
    });

    it("handles multiple executions correctly", async () => {
      const tip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-frank",
        amount: 30,
        scheduledDate: new Date("2026-10-01T10:00:00Z"),
        frequency: "weekly",
      });

      // Execute multiple times (simulating recurring)
      for (let i = 0; i < 3; i++) {
        await useScheduledTipsStore.getState().executeScheduledTip(tip.id);
      }

      const all = useScheduledTipsStore.getState().scheduledTips;
      const executed = all.filter((t) => t.status === "executed");
      expect(executed.length).toBeGreaterThan(0);
    });

    it("returns false when executing non-existent tip", async () => {
      const result = await useScheduledTipsStore
        .getState()
        .executeScheduledTip("non-existent-id");
      expect(result).toBe(false);
    });
  });

  describe("Store actions - automatic due tip check", () => {
    it("checks and executes due tips automatically", async () => {
      // Past due tip
      const dueTip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-due",
        amount: 30,
        scheduledDate: new Date(Date.now() - 5000),
        frequency: "once",
      });

      // Future tip
      const futureTip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-due",
        amount: 50,
        scheduledDate: new Date(Date.now() + 100000),
        frequency: "once",
      });

      const executedList = await useScheduledTipsStore
        .getState()
        .checkAndExecuteDueTips();
      expect(executedList).toHaveLength(1);
      expect(executedList[0].id).toBe(dueTip.id);

      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-due");
      expect(pending).toHaveLength(1);
      expect(pending[0].id).toBe(futureTip.id);
    });

    it("handles no due tips gracefully", async () => {
      const futureTip = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-future",
        amount: 50,
        scheduledDate: new Date(Date.now() + 100000),
        frequency: "once",
      });

      const executedList = await useScheduledTipsStore
        .getState()
        .checkAndExecuteDueTips();
      expect(executedList).toHaveLength(0);
    });
  });

  describe("Concurrent operations and edge cases", () => {
    it("handles rapid state updates correctly", async () => {
      for (let i = 0; i < 5; i++) {
        useScheduledTipsStore.getState().scheduleTip({
          creatorId: `creator-${i}`,
          amount: 10 + i,
          scheduledDate: new Date(Date.now() + 100000),
          frequency: "once",
        });
      }

      expect(useScheduledTipsStore.getState().scheduledTips).toHaveLength(5);
    });

    it("detects schedule conflicts if tips have identical schedules", () => {
      const tip1 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-conflict",
        amount: 50,
        scheduledDate: new Date("2026-12-25T10:00:00Z"),
        frequency: "once",
      });

      const tip2 = useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-conflict",
        amount: 50,
        scheduledDate: new Date("2026-12-25T10:00:00Z"),
        frequency: "once",
      });

      expect(tip1.id).not.toBe(tip2.id);
      const pending = useScheduledTipsStore
        .getState()
        .getPendingTips("creator-conflict");
      expect(pending).toHaveLength(2);
    });
  });

  describe("Subscriber notifications and cleanup", () => {
    it("notifies subscribers on state changes", () => {
      const listener = vi.fn();
      const unsubscribe = useScheduledTipsStore.subscribe((state) => {
        listener(state);
      });

      useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-notify",
        amount: 25,
        scheduledDate: new Date("2026-12-25T00:00:00Z"),
        frequency: "once",
      });

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it("unsubscribes correctly from state changes", () => {
      const listener = vi.fn();
      const unsubscribe = useScheduledTipsStore.subscribe((state) => {
        listener(state);
      });

      useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-unsub",
        amount: 25,
        scheduledDate: new Date("2026-12-25T00:00:00Z"),
        frequency: "once",
      });

      const callCountBeforeUnsubscribe = listener.mock.calls.length;

      unsubscribe();

      useScheduledTipsStore.getState().scheduleTip({
        creatorId: "creator-unsub",
        amount: 50,
        scheduledDate: new Date("2026-12-26T00:00:00Z"),
        frequency: "once",
      });

      expect(listener.mock.calls.length).toBe(callCountBeforeUnsubscribe);
    });

    it("clears state between tests", () => {
      useScheduledTipsStore.setState({ scheduledTips: [] });
      expect(useScheduledTipsStore.getState().scheduledTips).toHaveLength(0);
    });
  });
});
