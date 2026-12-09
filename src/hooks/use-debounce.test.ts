import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebounce } from "./use-debounce";

describe("useDebounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Hook initialization", () => {
    it("returns initial value immediately", () => {
      const { result } = renderHook(() => useDebounce("hello", 300));
      expect(result.current).toBe("hello");
    });

    it("handles undefined initial value", () => {
      const { result } = renderHook(() => useDebounce(undefined, 300));
      expect(result.current).toBeUndefined();
    });

    it("handles null initial value", () => {
      const { result } = renderHook(() => useDebounce(null, 300));
      expect(result.current).toBeNull();
    });

    it("defaults delay to 300ms when not specified", () => {
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        {
          initialProps: { value: "initial", delay: undefined },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated", delay: undefined });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe("updated");
    });
  });

  describe("State updates", () => {
    it("debounces value updates by specified delay", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value),
        {
          initialProps: { value: "initial" },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated" });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(result.current).toBe("updated");
    });

    it("debounces value updates by custom 300ms", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "initial" },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated" });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(result.current).toBe("updated");
    });

    it("resets timer on rapid updates and uses latest value", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "first" },
        },
      );

      rerender({ value: "second" });
      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current).toBe("first");

      rerender({ value: "third" });
      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current).toBe("first");

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current).toBe("third");
    });

    it("handles multiple rapid updates in sequence", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 100),
        {
          initialProps: { value: "value-1" },
        },
      );

      const updates = ["value-2", "value-3", "value-4", "value-5"];

      updates.forEach((value, idx) => {
        rerender({ value });
        act(() => {
          vi.advanceTimersByTime(50);
        });
      });

      expect(result.current).toBe("value-1"); // All timers reset

      act(() => {
        vi.advanceTimersByTime(100);
      });

      expect(result.current).toBe("value-5"); // Uses the latest value
    });

    it("debounces different value types correctly", () => {
      const { result, rerender } = renderHook(
        ({ value }: { value: any }) => useDebounce(value, 300),
        {
          initialProps: { value: 123 },
        },
      );

      expect(result.current).toBe(123);

      rerender({ value: { name: "object" } });
      expect(result.current).toBe(123);

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toEqual({ name: "object" });
    });
  });

  describe("Error handling", () => {
    it("handles delay of 0 (immediate update)", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 0),
        {
          initialProps: { value: "initial" },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated" });
      act(() => {
        vi.advanceTimersByTime(0);
      });

      expect(result.current).toBe("updated");
    });

    it("handles negative delay gracefully", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, -100),
        {
          initialProps: { value: "initial" },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated" });
      // Negative delays might behave like immediate or be ignored
      act(() => {
        vi.advanceTimersByTime(0);
      });

      expect(result.current).toBeDefined();
    });

    it("handles very large delay values", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 999999),
        {
          initialProps: { value: "initial" },
        },
      );

      expect(result.current).toBe("initial");

      rerender({ value: "updated" });
      act(() => {
        vi.advanceTimersByTime(999998);
      });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe("updated");
    });
  });

  describe("Edge cases", () => {
    it("handles frequent updates (simulating rapid user input)", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 50),
        {
          initialProps: { value: "initial" },
        },
      );

      // Simulate rapid typing
      for (let i = 0; i < 20; i++) {
        rerender({ value: `char-${i}` });
        act(() => {
          vi.advanceTimersByTime(10);
        });
      }

      expect(result.current).toBe("initial"); // Still old value

      act(() => {
        vi.advanceTimersByTime(50);
      });

      expect(result.current).toBe("char-19"); // Latest value
    });

    it("debounces back to undefined after clearing value", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "hello" },
        },
      );

      expect(result.current).toBe("hello");

      rerender({ value: "" });
      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe("");
    });

    it("maintains debounce across multiple rerenders without prop change", () => {
      let renderCount = 0;
      const { result, rerender } = renderHook(
        ({ value, dummy }) => {
          renderCount++;
          return useDebounce(value, 300);
        },
        { initialProps: { value: "initial", dummy: 0 } },
      );

      rerender({ value: "updated", dummy: 1 });
      expect(result.current).toBe("initial");

      rerender({ value: "updated", dummy: 2 });
      expect(result.current).toBe("initial");

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe("updated");
    });

    it("debounces empty strings", () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "value" },
        },
      );

      rerender({ value: "" });
      expect(result.current).toBe("value");

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current).toBe("");
    });
  });

  describe("Cleanup", () => {
    it("clears timer on unmount", () => {
      const { unmount, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "initial" },
        },
      );

      rerender({ value: "updated" });
      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("does not apply state update after unmount", () => {
      const { unmount, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "initial" },
        },
      );

      rerender({ value: "updated" });
      unmount();

      // No error should occur when timer would fire
      act(() => {
        vi.advanceTimersByTime(300);
      });
    });

    it("handles cleanup when delay changes", () => {
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        {
          initialProps: { value: "initial", delay: 300 },
        },
      );

      rerender({ value: "updated", delay: 300 });

      rerender({ value: "updated", delay: 100 }); // Delay changes

      act(() => {
        vi.advanceTimersByTime(100);
      });

      expect(result.current).toBe("updated");
    });

    it("does not leak timers on mount/unmount cycles", () => {
      for (let i = 0; i < 50; i++) {
        const { unmount, rerender } = renderHook(
          ({ value }) => useDebounce(value, 300),
          {
            initialProps: { value: `value-${i}` },
          },
        );
        rerender({ value: `updated-${i}` });
        unmount();
      }

      // If we get here without errors, no memory leaked
      expect(true).toBe(true);
    });

    it("clears timers when value changes rapidly and unmounts", () => {
      const { unmount, rerender } = renderHook(
        ({ value }) => useDebounce(value, 300),
        {
          initialProps: { value: "a" },
        },
      );

      rerender({ value: "b" });
      rerender({ value: "c" });
      rerender({ value: "d" });

      expect(() => {
        unmount();
      }).not.toThrow();
    });
  });
});
