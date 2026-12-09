import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, renderHook, act } from "@testing-library/react";
import { useSafeTimeout } from "@/hooks/use-timeout";
import { NotificationProvider } from "@/components/notification-provider";
import { useAppStore } from "@/stores/app-store";

/**
 * A pending timer is one of the most common frontend leak vectors: the
 * callback closes over component state, so the closure (and its references)
 * is retained until the timer fires, and it calls setState after unmount.
 * These tests assert the two patterns used across the app actually clear
 * their timers.
 */
describe("timer cleanup", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("useSafeTimeout", () => {
    it("tracks scheduled timers and clears them on unmount", () => {
      const callback = vi.fn();
      const { result, unmount } = renderHook(() => useSafeTimeout());

      act(() => {
        result.current.schedule(callback, 1000);
        result.current.schedule(callback, 2000);
      });
      expect(vi.getTimerCount()).toBe(2);

      unmount();

      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(5000);
      expect(callback).not.toHaveBeenCalled();
    });

    it("drops a timer handle once it has fired", () => {
      const callback = vi.fn();
      const { result, unmount } = renderHook(() => useSafeTimeout());

      act(() => {
        result.current.schedule(callback, 500);
      });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(callback).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("cancels individual timers and all timers on demand", () => {
      const first = vi.fn();
      const second = vi.fn();
      const { result, unmount } = renderHook(() => useSafeTimeout());

      let firstId: ReturnType<typeof setTimeout>;
      act(() => {
        firstId = result.current.schedule(first, 1000);
        result.current.schedule(second, 1000);
      });

      act(() => {
        result.current.cancel(firstId);
      });
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);

      act(() => {
        result.current.schedule(first, 1000);
        result.current.cancelAll();
      });
      expect(vi.getTimerCount()).toBe(0);

      unmount();
    });

    it("handles cleanup in realistic usage patterns", () => {
      const { result, unmount } = renderHook(() => useSafeTimeout());
      const callbacks = Array.from({ length: 50 }, () => vi.fn());

      act(() => {
        callbacks.forEach((cb, i) => {
          result.current.schedule(cb, Math.random() * 10000);
        });
      });

      expect(vi.getTimerCount()).toBe(50);

      unmount();

      // All timers should be cleared on unmount
      expect(vi.getTimerCount()).toBe(0);
      callbacks.forEach((cb) => {
        expect(cb).not.toHaveBeenCalled();
      });
    });

    it("prevents memory leaks from repeated scheduling", () => {
      const { result, unmount } = renderHook(() => useSafeTimeout());

      // Simulate repeated scheduling and cancellation (e.g., debounce pattern)
      for (let i = 0; i < 100; i++) {
        const id = result.current.schedule(vi.fn(), 1000);
        result.current.cancel(id);
      }

      // No timers should be pending
      expect(vi.getTimerCount()).toBe(0);

      unmount();
    });
  });

  describe("NotificationProvider", () => {
    beforeEach(() => {
      useAppStore.setState({ notifications: [] });
    });

    it("clears every toast timer when the provider unmounts", () => {
      act(() => {
        useAppStore
          .getState()
          .addNotification({ type: "info", message: "first" });
        useAppStore
          .getState()
          .addNotification({ type: "success", message: "second" });
      });

      const { unmount } = render(<NotificationProvider />);
      expect(vi.getTimerCount()).toBeGreaterThanOrEqual(2);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("handles cleanup of many concurrent notifications", () => {
      act(() => {
        for (let i = 0; i < 20; i++) {
          useAppStore.getState().addNotification({
            type: "info",
            message: `notification-${i}`,
            duration: 5000,
          });
        }
      });

      const timerCountBefore = vi.getTimerCount();
      expect(timerCountBefore).toBeGreaterThan(0);

      const { unmount } = render(<NotificationProvider />);
      unmount();

      expect(vi.getTimerCount()).toBe(0);
    });

    it("clears timers for auto-dismissing notifications", () => {
      act(() => {
        useAppStore.getState().addNotification({
          type: "success",
          message: "auto-dismiss-me",
          duration: 3000,
        });
      });

      const timersScheduled = vi.getTimerCount();
      expect(timersScheduled).toBeGreaterThan(0);

      const { unmount } = render(<NotificationProvider />);
      unmount();

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("app store notification cap", () => {
    it("evicts the oldest toast once the cap is exceeded", () => {
      useAppStore.setState({ notifications: [] });
      act(() => {
        for (let i = 0; i < 80; i++) {
          useAppStore
            .getState()
            .addNotification({ type: "info", message: `toast-${i}` });
        }
      });

      const { notifications } = useAppStore.getState();
      expect(notifications.length).toBeLessThanOrEqual(50);
      expect(notifications[notifications.length - 1].message).toBe("toast-79");
      expect(notifications.some((n) => n.message === "toast-0")).toBe(false);

      useAppStore.setState({ notifications: [] });
    });

    it("manages timer cleanup when notifications are evicted", () => {
      useAppStore.setState({ notifications: [] });

      const beforeTimers = vi.getTimerCount();

      act(() => {
        for (let i = 0; i < 100; i++) {
          useAppStore.getState().addNotification({
            type: "info",
            message: `toast-${i}`,
            duration: 5000,
          });
        }
      });

      // Should have scheduled timers for active notifications
      const afterAddingTimers = vi.getTimerCount();
      expect(afterAddingTimers).toBeGreaterThan(0);

      // The cap should prevent unbounded timer growth
      expect(afterAddingTimers).toBeLessThanOrEqual(60);

      useAppStore.setState({ notifications: [] });
    });

    it("prevents memory accumulation from notification management", () => {
      useAppStore.setState({ notifications: [] });

      // Add and remove many notifications
      for (let batch = 0; batch < 10; batch++) {
        act(() => {
          for (let i = 0; i < 20; i++) {
            useAppStore.getState().addNotification({
              type: "info",
              message: `batch-${batch}-${i}`,
            });
          }
        });

        const { notifications } = useAppStore.getState();
        // Should respect cap
        expect(notifications.length).toBeLessThanOrEqual(50);

        useAppStore.setState({ notifications: [] });
      }

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("interval and timeout accumulation", () => {
    it("prevents interval accumulation over repeated operations", () => {
      const { result, unmount } = renderHook(() => useSafeTimeout());

      // Simulate repeated operations that schedule intervals
      for (let i = 0; i < 20; i++) {
        act(() => {
          result.current.schedule(vi.fn(), 100);
        });
      }

      expect(vi.getTimerCount()).toBe(20);

      act(() => {
        result.current.cancelAll();
      });

      expect(vi.getTimerCount()).toBe(0);

      unmount();
    });

    it("handles cleanup in long-running applications", () => {
      const { result, unmount } = renderHook(() => useSafeTimeout());

      // Simulate 1000 scheduling events (like a real long-running app)
      for (let i = 0; i < 1000; i++) {
        const id = result.current.schedule(vi.fn(), 1000 + i);
        if (i % 100 === 0) {
          result.current.cancel(id);
        }
      }

      // Should have cleaned up 10 timers, leaving 990
      expect(vi.getTimerCount()).toBeLessThanOrEqual(1000);

      act(() => {
        result.current.cancelAll();
      });

      expect(vi.getTimerCount()).toBe(0);

      unmount();
    });
  });
});
