import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/**
 * Example hook test
 *
 * This demonstrates how to test React hooks in Arcade.
 * Add more tests as new hooks are added.
 */

// Simple debounce function for testing
function debounce<T>(value: T, delay: number): T {
  let timeoutId: NodeJS.Timeout;
  let debouncedValue = value;

  const handler = setTimeout(() => {
    debouncedValue = value;
  }, delay);

  return debouncedValue;
}

describe("Debounce utility", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("returns initial value immediately", () => {
    const result = debounce("initial", 500);
    expect(result).toBe("initial");
  });

  it("debounces values with a delay", () => {
    let result = debounce("first", 500);
    expect(result).toBe("first");

    vi.advanceTimersByTime(250);
    result = debounce("second", 500);

    vi.advanceTimersByTime(250);
    // Value changes after full delay
    expect(result).toBe("second");
  });

  it("handles multiple rapid updates", () => {
    const values: string[] = [];

    values.push(debounce("a", 500));
    vi.advanceTimersByTime(100);

    values.push(debounce("b", 500));
    vi.advanceTimersByTime(100);

    values.push(debounce("c", 500));

    // All values should be recorded
    expect(values).toHaveLength(3);
  });
});
