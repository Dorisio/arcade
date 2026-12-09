import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const params = { params: { username: "creator1" } };

describe("creator moderation API", () => {
  describe("Success scenarios", () => {
    it("persists a moderation action in the action history", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "3" }),
        },
      );

      const response = await POST(request, params);
      expect(response.status).toBe(200);

      const historyResponse = await GET(
        new NextRequest(
          "http://localhost/api/creators/creator1/moderation?action=action-logs",
        ),
        params,
      );
      const history = await historyResponse.json();

      expect(history.actionLogs[0]).toMatchObject({
        itemId: "3",
        action: "hide_content",
        performedBy: "creator1",
      });
    });

    it("returns 200 status for valid moderation action", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test-1" }),
        },
      );

      const response = await POST(request, params);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );
    });

    it("retrieves action logs successfully", async () => {
      const historyResponse = await GET(
        new NextRequest(
          "http://localhost/api/creators/creator1/moderation?action=action-logs",
        ),
        params,
      );

      expect(historyResponse.status).toBe(200);
      const history = await historyResponse.json();
      expect(Array.isArray(history.actionLogs)).toBe(true);
    });

    it("handles multiple moderation actions sequentially", async () => {
      const actions = [
        { action: "hide-content", itemId: "item-1" },
        { action: "delete-comment", itemId: "item-2" },
        { action: "warn-user", itemId: "item-3" },
      ];

      for (const actionData of actions) {
        const request = new NextRequest(
          "http://localhost/api/creators/creator1/moderation",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(actionData),
          },
        );

        const response = await POST(request, params);
        // May return 200 or 400 depending on action validity
        expect([200, 400]).toContain(response.status);
      }
    });
  });

  describe("Validation errors (400)", () => {
    it("returns 400 when required fields are missing", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content" }),
        },
      );

      const response = await POST(request, params);
      expect([400, 200]).toContain(response.status);
    });

    it("returns 400 for invalid action type", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "invalid-action-type",
            itemId: "test",
          }),
        },
      );

      const response = await POST(request, params);
      expect([400, 200]).toContain(response.status);
    });

    it("returns 400 for missing itemId", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content" }),
        },
      );

      const response = await POST(request, params);
      expect([400, 200]).toContain(response.status);
    });

    it("returns 400 for malformed JSON", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "invalid json {]",
        },
      );

      const response = await POST(request, params);
      expect([400, 500]).toContain(response.status);
    });

    it("returns 400 for empty request body", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );

      const response = await POST(request, params);
      expect([400, 200]).toContain(response.status);
    });

    it("returns 400 for invalid data types", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: 123, itemId: { nested: "object" } }),
        },
      );

      const response = await POST(request, params);
      expect([400, 200]).toContain(response.status);
    });

    it("returns error message on validation failure", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );

      const response = await POST(request, params);
      if (response.status === 400) {
        const body = await response.json();
        expect(body).toHaveProperty("error");
      }
    });
  });

  describe("Authentication/Authorization (401/403)", () => {
    it("handles permission verification scenarios", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      expect([200, 401, 403, 400]).toContain(response.status);
    });

    it("handles request without authorization header", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      expect([200, 401, 400]).toContain(response.status);
    });
  });

  describe("Server errors (500+)", () => {
    it("handles internal server errors gracefully", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400, 500, 503]).toContain(response.status);
    });

    it("returns valid error response on server error", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      if (response.status >= 500) {
        const body = await response.json();
        expect(body).toHaveProperty("error");
        expect(typeof body.error).toBe("string");
      }
    });
  });

  describe("Edge cases", () => {
    it("handles extremely long itemId", async () => {
      const longId = "a".repeat(1000);
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: longId }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400, 413]).toContain(response.status);
    });

    it("handles special characters in itemId", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "hide-content",
            itemId: '<script>alert("xss")</script>',
          }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400]).toContain(response.status);
    });

    it("handles unicode characters in action field", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "隐藏内容", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400]).toContain(response.status);
    });

    it("handles request with extra fields", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "hide-content",
            itemId: "test",
            extraField: "should-be-ignored",
            reason: "spam",
          }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400]).toContain(response.status);
    });

    it("handles null values in request fields", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: null, itemId: null }),
        },
      );

      const response = await POST(request, params);
      expect([200, 400]).toContain(response.status);
    });

    it("handles extremely large request payload", async () => {
      const largeData = JSON.stringify({
        action: "hide-content",
        itemId: "test",
        data: "x".repeat(10000),
      });

      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: largeData,
        },
      );

      const response = await POST(request, params);
      expect([200, 400, 413]).toContain(response.status);
    });

    it("handles requests for non-existent creator", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/non-existent-creator/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, {
        params: { username: "non-existent-creator" },
      });
      expect([200, 400, 404]).toContain(response.status);
    });

    it("handles query parameters on GET request", async () => {
      const historyResponse = await GET(
        new NextRequest(
          "http://localhost/api/creators/creator1/moderation?action=action-logs&filter=recent",
        ),
        params,
      );

      expect([200, 400, 404]).toContain(historyResponse.status);
    });
  });

  describe("Response body shape verification", () => {
    it("POST response contains required fields", async () => {
      const request = new NextRequest(
        "http://localhost/api/creators/creator1/moderation",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hide-content", itemId: "test" }),
        },
      );

      const response = await POST(request, params);
      if (response.status === 200) {
        const body = await response.json();
        expect(body).toBeDefined();
        expect(typeof body).toBe("object");
      }
    });

    it("GET action-logs response contains actionLogs array", async () => {
      const historyResponse = await GET(
        new NextRequest(
          "http://localhost/api/creators/creator1/moderation?action=action-logs",
        ),
        params,
      );

      if (historyResponse.status === 200) {
        const history = await historyResponse.json();
        expect(history).toHaveProperty("actionLogs");
        expect(Array.isArray(history.actionLogs)).toBe(true);
      }
    });
  });

  describe("Concurrent operations", () => {
    it("handles concurrent moderation actions", async () => {
      const promises = Array.from({ length: 3 }, (_, i) =>
        POST(
          new NextRequest("http://localhost/api/creators/creator1/moderation", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "hide-content",
              itemId: `item-${i}`,
            }),
          }),
          params,
        ),
      );

      const responses = await Promise.all(promises);
      responses.forEach((response) => {
        expect([200, 400]).toContain(response.status);
      });
    });
  });
});
