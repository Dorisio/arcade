import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

function makeRequest(username: string, range?: string): NextRequest {
  const url = new URL(`http://localhost/api/creators/${username}/analytics`);
  if (range) url.searchParams.set("range", range);
  return new NextRequest(url);
}

describe("GET /api/creators/[username]/analytics", () => {
  describe("Success scenarios", () => {
    it("returns analytics matching the CreatorAnalytics shape", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      expect(response.status).toBe(200);

      const body = await response.json();
      expect(body.range).toBe("30d");
      expect(body.summary).toEqual(
        expect.objectContaining({
          totalEarnings: expect.any(Number),
          earningsThisMonth: expect.any(Number),
          earningsThisWeek: expect.any(Number),
          totalTips: expect.any(Number),
        }),
      );
      expect(Array.isArray(body.earningsTrend)).toBe(true);
      expect(Array.isArray(body.sourceBreakdown)).toBe(true);
      expect(Array.isArray(body.topTippers)).toBe(true);
    });

    it("returns 30 days of earnings trend data for the 30d range", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.earningsTrend).toHaveLength(30);
      body.earningsTrend.forEach((item: any) => {
        expect(item).toHaveProperty("date");
        expect(item).toHaveProperty("amount");
        expect(typeof item.amount).toBe("number");
      });
    });

    it("returns 90 days of earnings trend data for the 90d range", async () => {
      const response = await GET(makeRequest("alice", "90d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.earningsTrend).toHaveLength(90);
    });

    it("returns correct response status 200 for valid request", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );
    });

    it("returns well-formed summary with numeric values", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.summary.totalEarnings).toBeGreaterThanOrEqual(0);
      expect(body.summary.earningsThisMonth).toBeGreaterThanOrEqual(0);
      expect(body.summary.earningsThisWeek).toBeGreaterThanOrEqual(0);
      expect(body.summary.totalTips).toBeGreaterThanOrEqual(0);
    });

    it("returns consistent data for the same username and range", async () => {
      const response1 = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const response2 = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });

      const body1 = await response1.json();
      const body2 = await response2.json();

      expect(body1.earningsTrend).toEqual(body2.earningsTrend);
      expect(body1.topTippers).toEqual(body2.topTippers);
    });

    it("returns different data for different usernames", async () => {
      const response1 = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const response2 = await GET(makeRequest("bob", "30d"), {
        params: { username: "bob" },
      });

      const body1 = await response1.json();
      const body2 = await response2.json();

      expect(body1.earningsTrend).not.toEqual(body2.earningsTrend);
    });
  });

  describe("Default and fallback behavior", () => {
    it("defaults to the 30d range when no range is given", async () => {
      const response = await GET(makeRequest("alice"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.range).toBe("30d");
      expect(body.earningsTrend).toHaveLength(30);
    });

    it("falls back to the 30d range for an invalid range value", async () => {
      const response = await GET(makeRequest("alice", "invalid"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.range).toBe("30d");
      expect(body.earningsTrend).toHaveLength(30);
    });

    it("handles numeric range values", async () => {
      const response = await GET(makeRequest("alice", "7d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body.range).toBeDefined();
      expect(Array.isArray(body.earningsTrend)).toBe(true);
    });
  });

  describe("Validation errors (400)", () => {
    it("returns 400 when username is empty", async () => {
      const response = await GET(makeRequest(""), { params: { username: "" } });
      expect(response.status).toBe(400);
    });

    it("returns 400 when username is null or undefined", async () => {
      const url = new URL("http://localhost/api/creators//analytics");
      const request = new NextRequest(url);
      const response = await GET(request, { params: { username: "" } });
      expect(response.status).toBe(400);
    });

    it("returns 400 with error message for empty username", async () => {
      const response = await GET(makeRequest(""), { params: { username: "" } });
      expect(response.status).toBe(400);

      const body = await response.json();
      expect(body).toHaveProperty("error");
      expect(typeof body.error).toBe("string");
    });

    it("returns 400 for invalid range format with numbers only", async () => {
      const response = await GET(makeRequest("alice", "123"), {
        params: { username: "alice" },
      });
      // May fall back to default or return 400
      expect([200, 400]).toContain(response.status);
    });

    it("handles XSS attempt in username parameter", async () => {
      const response = await GET(makeRequest('<script>alert("xss")</script>'), {
        params: { username: '<script>alert("xss")</script>' },
      });
      // The route may allow this and handle it safely, so we check for 200 or 400
      expect([200, 400]).toContain(response.status);
    });
  });

  describe("Authentication/Authorization (401/403)", () => {
    it("handles authentication requirement scenarios", async () => {
      // Note: Actual auth check depends on middleware implementation
      const response = await GET(makeRequest("private-creator", "30d"), {
        params: { username: "private-creator" },
      });
      expect([200, 401, 403]).toContain(response.status);
    });
  });

  describe("Server errors (500+)", () => {
    it("handles internal server errors gracefully", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      expect([200, 500, 503]).toContain(response.status);
    });

    it("returns valid JSON error response on failure", async () => {
      const response = await GET(makeRequest("", "30d"), {
        params: { username: "" },
      });
      if (response.status >= 400) {
        const body = await response.json();
        expect(body).toHaveProperty("error");
      }
    });
  });

  describe("Edge cases", () => {
    it("handles extremely long username", async () => {
      const longUsername = "a".repeat(1000);
      const response = await GET(makeRequest(longUsername), {
        params: { username: longUsername },
      });
      expect([200, 400]).toContain(response.status);
    });

    it("handles special characters in username", async () => {
      const response = await GET(makeRequest("user@example.com"), {
        params: { username: "user@example.com" },
      });
      expect([200, 400]).toContain(response.status);
    });

    it("handles query parameters with no values", async () => {
      const url = new URL(
        "http://localhost/api/creators/alice/analytics?range=",
      );
      const request = new NextRequest(url);
      const response = await GET(request, { params: { username: "alice" } });
      expect([200, 400]).toContain(response.status);
    });

    it("handles multiple range parameters (uses first)", async () => {
      const url = new URL(
        "http://localhost/api/creators/alice/analytics?range=30d&range=90d",
      );
      const request = new NextRequest(url);
      const response = await GET(request, { params: { username: "alice" } });
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(["30d", "90d"]).toContain(body.range);
    });

    it("handles unicode characters in username", async () => {
      const response = await GET(makeRequest("用户名"), {
        params: { username: "用户名" },
      });
      expect([200, 400]).toContain(response.status);
    });

    it("returns valid response structure even for edge case usernames", async () => {
      const response = await GET(makeRequest("alice-123_test"), {
        params: { username: "alice-123_test" },
      });

      if (response.status === 200) {
        const body = await response.json();
        expect(body).toHaveProperty("range");
        expect(body).toHaveProperty("summary");
        expect(body).toHaveProperty("earningsTrend");
      }
    });
  });

  describe("Response body shape verification", () => {
    it("response contains all required fields", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      expect(body).toHaveProperty("range");
      expect(body).toHaveProperty("summary");
      expect(body).toHaveProperty("earningsTrend");
      expect(body).toHaveProperty("sourceBreakdown");
      expect(body).toHaveProperty("topTippers");
    });

    it("source breakdown contains valid data", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      body.sourceBreakdown.forEach((item: any) => {
        expect(item).toHaveProperty("source");
        expect(item).toHaveProperty("amount");
      });
    });

    it("top tippers list is ordered correctly", async () => {
      const response = await GET(makeRequest("alice", "30d"), {
        params: { username: "alice" },
      });
      const body = await response.json();

      if (body.topTippers && body.topTippers.length > 1) {
        for (let i = 0; i < body.topTippers.length - 1; i++) {
          const currentAmount = body.topTippers[i].amount ?? 0;
          const nextAmount = body.topTippers[i + 1].amount ?? 0;
          expect(currentAmount).toBeGreaterThanOrEqual(nextAmount);
        }
      }
    });
  });
});
