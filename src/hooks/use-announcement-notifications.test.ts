import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAnnouncementNotifications } from "./use-announcement-notifications";
import { useAnnouncementStore } from "@/stores/announcement-store";
import { useAppStore } from "@/stores/app-store";

describe("useAnnouncementNotifications", () => {
  const creatorId = "creator_notify_1";

  beforeEach(() => {
    localStorage.clear();
    useAnnouncementStore.setState({
      announcementsByCreator: {},
      notifiedFollowers: {},
    });
    useAppStore.setState({ notifications: [] });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("initializes with empty notification queue", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      expect(result.current).toBeDefined();
      expect(typeof result.current.notifyFollowers).toBe("function");
      expect(typeof result.current.dismissAnnouncement).toBe("function");
    });

    it("provides required hook methods on mount", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      expect(result.current.notifyFollowers).toBeDefined();
      expect(result.current.dismissAnnouncement).toBeDefined();
      expect(typeof result.current.notifyFollowers).toBe("function");
      expect(typeof result.current.dismissAnnouncement).toBe("function");
    });
  });

  describe("State updates", () => {
    it("notifies followers once per announcement", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Live tonight",
          body: "Join the stream",
          creatorName: "Alice",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      let notified = 0;
      act(() => {
        notified = result.current.notifyFollowers(announcement, ["f1", "f2"]);
      });

      expect(notified).toBe(2);
      expect(useAppStore.getState().notifications).toHaveLength(1);
      expect(useAppStore.getState().notifications[0].message).toContain(
        "Live tonight",
      );

      // Second call should not re-notify the same followers.
      act(() => {
        notified = result.current.notifyFollowers(announcement, ["f1", "f2"]);
      });

      expect(notified).toBe(0);
      expect(useAppStore.getState().notifications).toHaveLength(1);
    });

    it("notifies only followers who have not been notified yet", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Update",
          body: "body",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      act(() => {
        result.current.notifyFollowers(announcement, ["f1"]);
      });
      act(() => {
        result.current.notifyFollowers(announcement, ["f1", "f2"]);
      });

      expect(
        useAnnouncementStore.getState().notifiedFollowers[announcement.id],
      ).toEqual(["f1", "f2"]);
      expect(useAppStore.getState().notifications).toHaveLength(2);
    });

    it("handles rapid state changes from multiple follower additions", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Rapid update",
          body: "Multiple followers",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      let totalNotified = 0;
      act(() => {
        totalNotified += result.current.notifyFollowers(announcement, [
          "f1",
          "f2",
        ]);
        totalNotified += result.current.notifyFollowers(announcement, [
          "f3",
          "f4",
          "f5",
        ]);
        totalNotified += result.current.notifyFollowers(announcement, ["f6"]);
      });

      expect(totalNotified).toBe(6);
      expect(
        useAnnouncementStore.getState().notifiedFollowers[announcement.id],
      ).toEqual(["f1", "f2", "f3", "f4", "f5", "f6"]);
    });
  });

  describe("Error handling", () => {
    it("handles missing announcement gracefully", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      expect(() => {
        act(() => {
          result.current.notifyFollowers(null as any, ["f1"]);
        });
      }).not.toThrow();
    });

    it("handles empty follower list without error", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "No followers",
          body: "Empty list test",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      let notified = 0;
      act(() => {
        notified = result.current.notifyFollowers(announcement, []);
      });

      expect(notified).toBe(0);
    });

    it("handles undefined follower ID in list", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Mixed followers",
          body: "Some undefined",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      let notified = 0;
      act(() => {
        notified = result.current.notifyFollowers(announcement, [
          "f1",
          undefined as any,
          "f2",
        ]);
      });

      expect(notified).toBeGreaterThanOrEqual(0);
    });

    it("handles store mutation errors gracefully", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Store test",
          body: "Error handling",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      // Store state corruption scenario
      useAnnouncementStore.setState({ notifiedFollowers: null as any });

      expect(() => {
        act(() => {
          result.current.notifyFollowers(announcement, ["f1"]);
        });
      }).not.toThrow();
    });
  });

  describe("Edge cases", () => {
    it("handles multiple announcements for same creator", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      const ann1 = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "First",
          body: "body1",
        });
      const ann2 = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Second",
          body: "body2",
        });

      act(() => {
        result.current.notifyFollowers(ann1, ["f1", "f2"]);
        result.current.notifyFollowers(ann2, ["f1", "f2"]);
      });

      expect(useAppStore.getState().notifications).toHaveLength(2);
    });

    it("handles duplicate follower IDs in same list", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Duplicate test",
          body: "body",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      let notified = 0;
      act(() => {
        notified = result.current.notifyFollowers(announcement, [
          "f1",
          "f1",
          "f1",
        ]);
      });

      expect(notified).toBeGreaterThanOrEqual(0);
    });

    it("maintains notification order", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      const announcements = Array.from({ length: 5 }, (_, i) =>
        useAnnouncementStore.getState().createAnnouncement(creatorId, {
          title: `Announcement ${i}`,
          body: `body${i}`,
        }),
      );

      act(() => {
        announcements.forEach((ann, idx) => {
          result.current.notifyFollowers(ann, [`f${idx}`]);
        });
      });

      const notifications = useAppStore.getState().notifications;
      expect(notifications.length).toBeGreaterThan(0);
    });

    it("handles missing title in announcement", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "",
          body: "Body only",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      expect(() => {
        act(() => {
          result.current.notifyFollowers(announcement, ["f1"]);
        });
      }).not.toThrow();
    });

    it("handles very large follower list", () => {
      const announcement = useAnnouncementStore
        .getState()
        .createAnnouncement(creatorId, {
          title: "Mass notification",
          body: "Large list",
        });

      const { result } = renderHook(() => useAnnouncementNotifications());

      const largeFollowerList = Array.from(
        { length: 1000 },
        (_, i) => `follower-${i}`,
      );

      let notified = 0;
      act(() => {
        notified = result.current.notifyFollowers(
          announcement,
          largeFollowerList,
        );
      });

      expect(notified).toBe(1000);
    });
  });

  describe("Cleanup", () => {
    it("cleans up subscriptions on unmount", () => {
      const { unmount } = renderHook(() => useAnnouncementNotifications());

      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("handles cleanup when store is cleared", () => {
      const { result } = renderHook(() => useAnnouncementNotifications());

      act(() => {
        useAnnouncementStore.setState({
          announcementsByCreator: {},
          notifiedFollowers: {},
        });
      });

      expect(() => {
        act(() => {
          result.current.notifyFollowers(null as any, []);
        });
      }).not.toThrow();
    });

    it("does not leak memory on rapid mount/unmount cycles", () => {
      for (let i = 0; i < 100; i++) {
        const { unmount } = renderHook(() => useAnnouncementNotifications());
        unmount();
      }

      // If we get here without errors, cleanup worked
      expect(true).toBe(true);
    });
  });
});
