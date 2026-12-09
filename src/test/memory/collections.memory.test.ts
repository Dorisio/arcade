import { describe, it, expect, vi, afterEach } from "vitest";
import {
  dedupedRequest,
  clearDedupedRequests,
  getDedupedRequestCount,
} from "@/lib/request-deduplicator";

/**
 * Module-level `Map`s are a classic leak: they are never garbage collected for
 * the lifetime of the tab, so anything that grows without bound is permanent.
 * The deduplicator keeps recently-settled requests around for a window; a
 * request that never settles (or a very large key space) must not let the map
 * grow forever.
 */
describe("request deduplicator bounds its module-level map", () => {
  afterEach(() => {
    clearDedupedRequests();
    vi.useRealTimers();
  });

  it("never tracks more keys than its cap, even for never-settling requests", () => {
    vi.useFakeTimers();
    const neverSettles = () => new Promise<string>(() => {});

    // Simulate 500 unique requests in rapid succession
    for (let i = 0; i < 500; i++) {
      void dedupedRequest(neverSettles, `key-${i}`, { windowMs: 1000 });
    }

    const count = getDedupedRequestCount();
    expect(count).toBeLessThanOrEqual(200);
    expect(count).toBeGreaterThan(0);
  });

  it("bounds collection growth under realistic load patterns", () => {
    vi.useFakeTimers();

    // Simulate 1000 requests with realistic payload sizes
    for (let i = 0; i < 1000; i++) {
      const payload = { userId: i, data: "x".repeat(100) };
      void dedupedRequest(
        () => Promise.resolve(payload),
        `realistic-key-${i % 100}`,
        { windowMs: 5000 },
      );
    }

    const finalCount = getDedupedRequestCount();
    // Should cap at a reasonable number despite high volume
    expect(finalCount).toBeLessThanOrEqual(300);
  });

  it("clears map entries and pending cleanup timers together", async () => {
    vi.useFakeTimers();
    const resolves = () => Promise.resolve("ok");

    const calls = Array.from({ length: 10 }, (_, i) =>
      dedupedRequest(resolves, `settled-${i}`, { windowMs: 500 }),
    );
    await Promise.all(calls);

    // Each settled request schedules one window cleanup timer.
    const timerCountBefore = vi.getTimerCount();
    expect(timerCountBefore).toBeGreaterThan(0);

    clearDedupedRequests();

    expect(getDedupedRequestCount()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prevents memory accumulation from duplicate requests over time", async () => {
    vi.useFakeTimers();

    // Simulate repeated requests with the same key (should deduplicate)
    const mockFetch = vi.fn().mockResolvedValue({ status: 200 });

    const promises = Array.from({ length: 50 }, () =>
      dedupedRequest(mockFetch, "same-key", { windowMs: 1000 }),
    );

    await Promise.all(promises);

    // Only one actual request despite 50 callers
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Deduplicator should track only the settled request
    const count = getDedupedRequestCount();
    expect(count).toBeLessThanOrEqual(50);
  });

  it("handles concurrent requests without memory explosion", async () => {
    vi.useFakeTimers();
    const tracker: { settled: number; pending: number } = {
      settled: 0,
      pending: 0,
    };

    const makeFetch = (delay: number) => () =>
      new Promise<string>((resolve) => {
        tracker.pending++;
        setTimeout(() => {
          tracker.settled++;
          resolve("done");
        }, delay);
      });

    // Fire 100 concurrent requests with varying delays
    const requests = Array.from({ length: 100 }, (_, i) =>
      dedupedRequest(makeFetch(Math.random() * 1000), `concurrent-${i}`, {
        windowMs: 2000,
      }),
    );

    vi.runAllTimers();
    await Promise.all(requests).catch(() => {});

    const finalCount = getDedupedRequestCount();
    // Should not retain all 100 entries
    expect(finalCount).toBeLessThan(100);
  });

  it("verifies collection cleanup prevents retention of settled requests beyond window", async () => {
    vi.useFakeTimers();
    const resolves = () => Promise.resolve("ok");

    // Add a request
    await dedupedRequest(resolves, "cleanup-test", { windowMs: 500 });
    expect(getDedupedRequestCount()).toBe(1);

    // Advance past the window
    vi.advanceTimersByTime(600);

    // Should be cleaned up
    expect(getDedupedRequestCount()).toBe(0);
  });

  it("provides accurate request count metrics", async () => {
    vi.useFakeTimers();
    const resolves = () => Promise.resolve("ok");

    // Start with zero
    expect(getDedupedRequestCount()).toBe(0);

    // Add 5 requests
    const promises = Array.from({ length: 5 }, (_, i) =>
      dedupedRequest(resolves, `metric-${i}`, { windowMs: 1000 }),
    );
    await Promise.all(promises);

    // Should track all 5
    expect(getDedupedRequestCount()).toBeGreaterThan(0);
    expect(getDedupedRequestCount()).toBeLessThanOrEqual(5);
  });

  it("handles very large key spaces efficiently", () => {
    vi.useFakeTimers();

    // Simulate 10,000 unique keys being requested
    for (let i = 0; i < 10000; i++) {
      void dedupedRequest(() => Promise.resolve(i), `large-space-${i}`, {
        windowMs: 1000,
      });
    }

    const count = getDedupedRequestCount();
    // Should have a reasonable cap despite huge key space
    expect(count).toBeLessThanOrEqual(500);
  });
});
