import { describe, it, expect, beforeEach, vi } from "vitest";
import { usePushNotificationPreferenceStore } from "./push-notification-preference-store";

describe("usePushNotificationPreferenceStore", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    usePushNotificationPreferenceStore.setState({ optedIn: false });
  });

  describe("Initial state verification", () => {
    it("defaults to opted out", () => {
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(false);
    });
  });

  describe("Push notification opt-in state management", () => {
    it("sets opted-in to true", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(true);
    });

    it("sets opted-in back to false", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      usePushNotificationPreferenceStore.getState().setOptedIn(false);
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(false);
    });

    it("handles rapid toggle of opt-in state", () => {
      for (let i = 0; i < 4; i++) {
        usePushNotificationPreferenceStore.getState().setOptedIn(i % 2 === 0);
      }
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(false);
    });
  });

  describe("Storage persistence", () => {
    it("persists the opt-in flag to localStorage", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(true);

      const stored = JSON.parse(
        localStorage.getItem("Dorisio-push-notification-preference") || "{}",
      );
      expect(stored.state.optedIn).toBe(true);
    });

    it("persists false state to localStorage", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(false);

      const stored = JSON.parse(
        localStorage.getItem("Dorisio-push-notification-preference") || "{}",
      );
      expect(stored.state.optedIn).toBe(false);
    });

    it("persists multiple state changes sequentially", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      let stored = JSON.parse(
        localStorage.getItem("Dorisio-push-notification-preference") || "{}",
      );
      expect(stored.state.optedIn).toBe(true);

      usePushNotificationPreferenceStore.getState().setOptedIn(false);
      stored = JSON.parse(
        localStorage.getItem("Dorisio-push-notification-preference") || "{}",
      );
      expect(stored.state.optedIn).toBe(false);
    });
  });

  describe("Storage restoration", () => {
    it("restores a persisted opt-in preference across a simulated reload", async () => {
      vi.resetModules();
      localStorage.setItem(
        "Dorisio-push-notification-preference",
        JSON.stringify({ state: { optedIn: true }, version: 0 }),
      );

      const { usePushNotificationPreferenceStore: reloaded } =
        await import("./push-notification-preference-store");

      await vi.waitFor(() => {
        expect(reloaded.getState().optedIn).toBe(true);
      });
    });

    it("restores false opt-in state from storage", async () => {
      vi.resetModules();
      localStorage.setItem(
        "Dorisio-push-notification-preference",
        JSON.stringify({ state: { optedIn: false }, version: 0 }),
      );

      const { usePushNotificationPreferenceStore: reloaded } =
        await import("./push-notification-preference-store");

      await vi.waitFor(() => {
        expect(reloaded.getState().optedIn).toBe(false);
      });
    });

    it("handles corrupted localStorage gracefully", async () => {
      vi.resetModules();
      localStorage.setItem(
        "Dorisio-push-notification-preference",
        "invalid json {]",
      );

      const { usePushNotificationPreferenceStore: reloaded } =
        await import("./push-notification-preference-store");

      await vi.waitFor(() => {
        const state = reloaded.getState();
        expect(state.optedIn).toBe(false);
      });
    });

    it("handles missing localStorage gracefully", async () => {
      vi.resetModules();
      localStorage.clear();

      const { usePushNotificationPreferenceStore: reloaded } =
        await import("./push-notification-preference-store");

      await vi.waitFor(() => {
        expect(reloaded.getState().optedIn).toBe(false);
      });
    });

    it("handles malformed storage version gracefully", async () => {
      vi.resetModules();
      localStorage.setItem(
        "Dorisio-push-notification-preference",
        JSON.stringify({ state: { optedIn: true }, version: -1 }),
      );

      const { usePushNotificationPreferenceStore: reloaded } =
        await import("./push-notification-preference-store");

      await vi.waitFor(() => {
        const state = reloaded.getState();
        expect(typeof state.optedIn).toBe("boolean");
      });
    });
  });

  describe("Multiple sequential state transitions", () => {
    it("handles repeated opt-in and opt-out cycles", () => {
      for (let i = 0; i < 3; i++) {
        usePushNotificationPreferenceStore.getState().setOptedIn(true);
        expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(
          true,
        );

        usePushNotificationPreferenceStore.getState().setOptedIn(false);
        expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(
          false,
        );
      }
    });

    it("maintains consistency after rapid state changes", () => {
      const finalState = true;
      usePushNotificationPreferenceStore.getState().setOptedIn(false);
      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      usePushNotificationPreferenceStore.getState().setOptedIn(false);
      usePushNotificationPreferenceStore.getState().setOptedIn(finalState);

      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(
        finalState,
      );
    });
  });

  describe("Concurrent updates", () => {
    it("handles concurrent state updates", () => {
      const updates = [true, false, true, false, true];
      updates.forEach((state) => {
        usePushNotificationPreferenceStore.getState().setOptedIn(state);
      });

      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(
        updates[updates.length - 1],
      );
    });
  });

  describe("Subscriber notifications", () => {
    it("notifies subscribers on state changes", () => {
      const listener = vi.fn();
      const unsubscribe = usePushNotificationPreferenceStore.subscribe(
        (state) => {
          listener(state);
        },
      );

      usePushNotificationPreferenceStore.getState().setOptedIn(true);

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it("unsubscribes correctly from state changes", () => {
      const listener = vi.fn();
      const unsubscribe = usePushNotificationPreferenceStore.subscribe(
        (state) => {
          listener(state);
        },
      );

      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      const callCountBeforeUnsubscribe = listener.mock.calls.length;

      unsubscribe();

      usePushNotificationPreferenceStore.getState().setOptedIn(false);

      expect(listener.mock.calls.length).toBe(callCountBeforeUnsubscribe);
    });

    it("handles multiple subscribers independently", () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      const unsubscribe1 = usePushNotificationPreferenceStore.subscribe(
        (state) => {
          listener1(state);
        },
      );

      const unsubscribe2 = usePushNotificationPreferenceStore.subscribe(
        (state) => {
          listener2(state);
        },
      );

      usePushNotificationPreferenceStore.getState().setOptedIn(true);

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();

      unsubscribe1();

      usePushNotificationPreferenceStore.getState().setOptedIn(false);

      const listener1CallCount = listener1.mock.calls.length;
      const listener2CallCount = listener2.mock.calls.length;

      expect(listener2CallCount).toBeGreaterThan(listener1CallCount);
    });
  });

  describe("Cleanup and state reset", () => {
    it("resets state to defaults between tests", () => {
      usePushNotificationPreferenceStore.setState({ optedIn: true });
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(true);

      usePushNotificationPreferenceStore.setState({ optedIn: false });
      expect(usePushNotificationPreferenceStore.getState().optedIn).toBe(false);
    });

    it("clears localStorage correctly", () => {
      usePushNotificationPreferenceStore.getState().setOptedIn(true);
      localStorage.clear();

      expect(
        localStorage.getItem("Dorisio-push-notification-preference"),
      ).toBeNull();
    });
  });
});
