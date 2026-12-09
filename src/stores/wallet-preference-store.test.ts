import { describe, it, expect, beforeEach, vi } from "vitest";
import { useWalletPreferenceStore } from "./wallet-preference-store";

describe("useWalletPreferenceStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useWalletPreferenceStore.setState({
      defaultWalletId: null,
      lastUsedWalletByCreator: {},
    });
  });

  describe("Initial state verification", () => {
    it("starts with no default wallet and no history", () => {
      const state = useWalletPreferenceStore.getState();
      expect(state.defaultWalletId).toBeNull();
      expect(state.lastUsedWalletByCreator).toEqual({});
    });
  });

  describe("Default wallet management", () => {
    it("sets and persists a default wallet id", () => {
      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-1");
      expect(useWalletPreferenceStore.getState().defaultWalletId).toBe(
        "wallet-1",
      );

      const stored = JSON.parse(
        localStorage.getItem("Dorisio-wallet-preference") || "{}",
      );
      expect(stored.state?.defaultWalletId).toBe("wallet-1");
    });

    it("updates default wallet to a new value", () => {
      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-1");
      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-2");

      expect(useWalletPreferenceStore.getState().defaultWalletId).toBe(
        "wallet-2",
      );
    });

    it("clears default wallet when set to null", () => {
      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-1");
      useWalletPreferenceStore.getState().setDefaultWalletId(null);

      expect(useWalletPreferenceStore.getState().defaultWalletId).toBeNull();
    });
  });

  describe("Per-creator wallet tracking", () => {
    it("records the last used wallet per creator independently", () => {
      const { setLastUsedWallet } = useWalletPreferenceStore.getState();

      setLastUsedWallet("creator-a", "wallet-1");
      setLastUsedWallet("creator-b", "wallet-2");

      const state = useWalletPreferenceStore.getState();
      expect(state.lastUsedWalletByCreator["creator-a"]).toBe("wallet-1");
      expect(state.lastUsedWalletByCreator["creator-b"]).toBe("wallet-2");
    });

    it("overwrites the last used wallet for the same creator", () => {
      const { setLastUsedWallet } = useWalletPreferenceStore.getState();

      setLastUsedWallet("creator-a", "wallet-1");
      setLastUsedWallet("creator-a", "wallet-2");

      expect(
        useWalletPreferenceStore.getState().lastUsedWalletByCreator[
          "creator-a"
        ],
      ).toBe("wallet-2");
    });

    it("handles multiple creator wallet preferences edge cases", () => {
      const { setLastUsedWallet, getPreferredWalletId } =
        useWalletPreferenceStore.getState();

      setLastUsedWallet("creator-1", "wallet-a");
      setLastUsedWallet("creator-2", "wallet-b");
      setLastUsedWallet("creator-3", "wallet-c");

      expect(getPreferredWalletId("creator-1")).toBe("wallet-a");
      expect(getPreferredWalletId("creator-2")).toBe("wallet-b");
      expect(getPreferredWalletId("creator-3")).toBe("wallet-c");
    });

    it("handles wallet switching during preference updates", () => {
      const { setLastUsedWallet, setDefaultWalletId, getPreferredWalletId } =
        useWalletPreferenceStore.getState();

      setDefaultWalletId("wallet-default");
      setLastUsedWallet("creator-a", "wallet-last-used");

      // Switch back to default
      useWalletPreferenceStore.setState({
        lastUsedWalletByCreator: { "creator-a": null },
      });

      expect(getPreferredWalletId("creator-a")).toBe("wallet-default");
    });
  });

  describe("Wallet preference selection logic", () => {
    it("prefers the per-creator last-used wallet over the default", () => {
      const { setDefaultWalletId, setLastUsedWallet, getPreferredWalletId } =
        useWalletPreferenceStore.getState();

      setDefaultWalletId("wallet-default");
      setLastUsedWallet("creator-a", "wallet-last-used");

      expect(getPreferredWalletId("creator-a")).toBe("wallet-last-used");
    });

    it("falls back to the default wallet when no per-creator history exists", () => {
      const { setDefaultWalletId, getPreferredWalletId } =
        useWalletPreferenceStore.getState();

      setDefaultWalletId("wallet-default");

      expect(getPreferredWalletId("creator-unknown")).toBe("wallet-default");
    });

    it("returns null when there is neither a default nor per-creator history", () => {
      expect(
        useWalletPreferenceStore.getState().getPreferredWalletId("creator-a"),
      ).toBeNull();
    });
  });

  describe("State persistence and restoration", () => {
    it("persists wallet preferences to localStorage", () => {
      const { setDefaultWalletId, setLastUsedWallet } =
        useWalletPreferenceStore.getState();

      setDefaultWalletId("wallet-default");
      setLastUsedWallet("creator-a", "wallet-1");

      const stored = JSON.parse(
        localStorage.getItem("Dorisio-wallet-preference") || "{}",
      );
      expect(stored.state.defaultWalletId).toBe("wallet-default");
      expect(stored.state.lastUsedWalletByCreator["creator-a"]).toBe(
        "wallet-1",
      );
    });

    it("restores wallet preferences from localStorage", async () => {
      vi.resetModules();
      localStorage.setItem(
        "Dorisio-wallet-preference",
        JSON.stringify({
          state: {
            defaultWalletId: "wallet-persisted",
            lastUsedWalletByCreator: { "creator-a": "wallet-1" },
          },
          version: 0,
        }),
      );

      const { useWalletPreferenceStore: reloaded } =
        await import("./wallet-preference-store");

      await vi.waitFor(() => {
        const state = reloaded.getState();
        expect(state.defaultWalletId).toBe("wallet-persisted");
      });
    });

    it("handles corrupted localStorage gracefully", async () => {
      vi.resetModules();
      localStorage.setItem("Dorisio-wallet-preference", "invalid json {]");

      const { useWalletPreferenceStore: reloaded } =
        await import("./wallet-preference-store");

      await vi.waitFor(() => {
        const state = reloaded.getState();
        expect(state.defaultWalletId).toBeNull();
        expect(state.lastUsedWalletByCreator).toEqual({});
      });
    });
  });

  describe("Concurrent updates", () => {
    it("handles concurrent wallet updates correctly", () => {
      const { setDefaultWalletId, setLastUsedWallet } =
        useWalletPreferenceStore.getState();

      setDefaultWalletId("wallet-default");
      setLastUsedWallet("creator-a", "wallet-1");
      setDefaultWalletId("wallet-new-default");
      setLastUsedWallet("creator-a", "wallet-2");

      const state = useWalletPreferenceStore.getState();
      expect(state.defaultWalletId).toBe("wallet-new-default");
      expect(state.lastUsedWalletByCreator["creator-a"]).toBe("wallet-2");
    });

    it("maintains per-creator preferences during concurrent updates", () => {
      const { setLastUsedWallet } = useWalletPreferenceStore.getState();

      setLastUsedWallet("creator-a", "wallet-1");
      setLastUsedWallet("creator-b", "wallet-2");
      setLastUsedWallet("creator-a", "wallet-3");
      setLastUsedWallet("creator-c", "wallet-4");

      const state = useWalletPreferenceStore.getState();
      expect(state.lastUsedWalletByCreator["creator-a"]).toBe("wallet-3");
      expect(state.lastUsedWalletByCreator["creator-b"]).toBe("wallet-2");
      expect(state.lastUsedWalletByCreator["creator-c"]).toBe("wallet-4");
    });
  });

  describe("Subscriber notifications", () => {
    it("notifies subscribers on wallet preference changes", () => {
      const listener = vi.fn();
      const unsubscribe = useWalletPreferenceStore.subscribe((state) => {
        listener(state);
      });

      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-1");

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it("unsubscribes correctly from state changes", () => {
      const listener = vi.fn();
      const unsubscribe = useWalletPreferenceStore.subscribe((state) => {
        listener(state);
      });

      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-1");
      const callCountBeforeUnsubscribe = listener.mock.calls.length;

      unsubscribe();

      useWalletPreferenceStore.getState().setDefaultWalletId("wallet-2");

      expect(listener.mock.calls.length).toBe(callCountBeforeUnsubscribe);
    });
  });
});
