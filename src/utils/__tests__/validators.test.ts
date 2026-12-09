import { describe, it, expect } from "vitest";
import { z } from "zod";

/**
 * Example utility test
 * 
 * This demonstrates how to test utility functions in Arcade.
 * Add more tests as the application grows.
 */

// Simple validator to test
const emailSchema = z.string().email();
const usernameSchema = z.string().min(3).max(20);

describe("Validators", () => {
  describe("Email validation", () => {
    it("validates correct email format", () => {
      expect(() => emailSchema.parse("user@example.com")).not.toThrow();
    });

    it("rejects invalid email", () => {
      expect(() => emailSchema.parse("not-an-email")).toThrow();
    });
  });

  describe("Username validation", () => {
    it("accepts valid username", () => {
      const result = usernameSchema.safeParse("alice");
      expect(result.success).toBe(true);
    });

    it("rejects username that is too short", () => {
      const result = usernameSchema.safeParse("ab");
      expect(result.success).toBe(false);
    });

    it("rejects username that is too long", () => {
      const result = usernameSchema.safeParse("a".repeat(21));
      expect(result.success).toBe(false);
    });
  });
});
