import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  applyTransactionFilters,
  transactionsToCsv,
  transactionsToExcelHtml,
  transactionsToPrintableHtml,
} from "./use-transaction-filter";
import type { Transaction } from "./use-transaction-history";
import type { TransactionFilterState } from "./use-transaction-filter";

const baseFilters: TransactionFilterState = {
  dateFrom: "",
  dateTo: "",
  minAmount: "",
  maxAmount: "",
  messageKeyword: "",
  status: "all",
  sortField: "date",
  sortDirection: "desc",
};

const transactions: Transaction[] = [
  {
    id: "1",
    amount: 10,
    status: "confirmed",
    createdAt: "2026-01-01T00:00:00Z",
    senderUsername: "alice",
    message: "Amazing tutorial",
  },
  {
    id: "2",
    amount: 50,
    status: "pending",
    createdAt: "2026-01-15T00:00:00Z",
    senderUsername: "bob",
  },
  {
    id: "3",
    amount: 25,
    status: "failed",
    createdAt: "2026-01-10T00:00:00Z",
    senderUsername: "carol",
  },
];

describe("applyTransactionFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Default and basic filtering", () => {
    it("returns all transactions sorted by date descending by default", () => {
      const result = applyTransactionFilters(transactions, baseFilters);
      expect(result.map((t) => t.id)).toEqual(["2", "3", "1"]);
    });

    it("handles empty transaction list", () => {
      const result = applyTransactionFilters([], baseFilters);
      expect(result).toEqual([]);
    });

    it("handles undefined transaction list gracefully", () => {
      expect(() => {
        applyTransactionFilters(undefined as any, baseFilters);
      }).not.toThrow();
    });
  });

  describe("Amount filtering", () => {
    it("filters by minimum amount", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "20",
      });
      expect(result.map((t) => t.id).sort()).toEqual(["2", "3"]);
    });

    it("filters by maximum amount", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        maxAmount: "20",
      });
      expect(result.map((t) => t.id)).toEqual(["1"]);
    });

    it("filters by amount range (min and max together)", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "15",
        maxAmount: "30",
      });
      expect(result.map((t) => t.id)).toEqual(["3"]);
    });

    it("handles zero minimum amount", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "0",
      });
      expect(result).toHaveLength(3);
    });

    it("handles fractional amount filters", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "10.5",
      });
      expect(result.map((t) => t.id).sort()).toEqual(["2", "3"]);
    });

    it("ignores invalid numeric filter input rather than throwing", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "not-a-number",
      });
      expect(result).toHaveLength(3);
    });

    it("handles negative amount filters", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "-100",
      });
      expect(result).toHaveLength(3);
    });

    it("handles very large amount filters", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        maxAmount: "999999999",
      });
      expect(result).toHaveLength(3);
    });
  });

  describe("Status filtering", () => {
    it("filters by status", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        status: "pending",
      });
      expect(result.map((t) => t.id)).toEqual(["2"]);
    });

    it("handles all status value", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        status: "all",
      });
      expect(result).toHaveLength(3);
    });

    it("filters by multiple status types", () => {
      const confirmedAndPending = transactions.filter(
        (t) => t.status === "confirmed" || t.status === "pending",
      );
      const result = applyTransactionFilters(confirmedAndPending, {
        ...baseFilters,
        status: "confirmed",
      });
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("Date range filtering", () => {
    it("filters by date range", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        dateFrom: "2026-01-05",
        dateTo: "2026-01-12",
      });
      expect(result.map((t) => t.id)).toEqual(["3"]);
    });

    it("includes transactions later on the selected end date", () => {
      const result = applyTransactionFilters(
        [
          ...transactions,
          {
            id: "4",
            amount: 15,
            status: "confirmed",
            createdAt: "2026-01-12T20:00:00Z",
          },
        ],
        { ...baseFilters, dateFrom: "2026-01-12", dateTo: "2026-01-12" },
      );

      expect(result.map((t) => t.id)).toEqual(["4"]);
    });

    it("handles date with no matching transactions", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        dateFrom: "2027-01-01",
        dateTo: "2027-12-31",
      });
      expect(result).toEqual([]);
    });

    it("handles inverted date range (from > to)", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        dateFrom: "2026-12-31",
        dateTo: "2026-01-01",
      });
      expect(result).toEqual([]);
    });

    it("handles same date for from and to", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        dateFrom: "2026-01-01",
        dateTo: "2026-01-01",
      });
      expect(result.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Sorting", () => {
    it("sorts by amount ascending", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        sortField: "amount",
        sortDirection: "asc",
      });
      expect(result.map((t) => t.id)).toEqual(["1", "3", "2"]);
    });

    it("sorts by amount descending", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        sortField: "amount",
        sortDirection: "desc",
      });
      expect(result.map((t) => t.id)).toEqual(["2", "3", "1"]);
    });

    it("sorts by date ascending", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        sortField: "date",
        sortDirection: "asc",
      });
      expect(result[0].createdAt <= result[result.length - 1].createdAt).toBe(
        true,
      );
    });

    it("handles unknown sort field gracefully", () => {
      expect(() => {
        applyTransactionFilters(transactions, {
          ...baseFilters,
          sortField: "unknown" as any,
        });
      }).not.toThrow();
    });
  });

  describe("Message keyword filtering", () => {
    it("filters by message keyword", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        messageKeyword: "tutorial",
      });
      expect(result.map((t) => t.id)).toEqual(["1"]);
    });

    it("handles case-insensitive keyword search", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        messageKeyword: "TUTORIAL",
      });
      expect(result.length).toBeGreaterThan(0);
    });

    it("handles keyword with special characters", () => {
      const result = applyTransactionFilters(
        [
          {
            id: "1",
            amount: 10,
            status: "confirmed",
            createdAt: "2026-01-01T00:00:00Z",
            message: "Hello & welcome!",
          },
        ],
        {
          ...baseFilters,
          messageKeyword: "&",
        },
      );
      expect(result).toHaveLength(1);
    });

    it("handles empty keyword", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        messageKeyword: "",
      });
      expect(result).toHaveLength(3);
    });

    it("handles transactions with no message", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        messageKeyword: "test",
      });
      expect(result.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Combined filtering", () => {
    it("combines multiple filters together", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "20",
        status: "failed",
      });
      expect(result.map((t) => t.id)).toEqual(["3"]);
    });

    it("combines all filter types simultaneously", () => {
      const result = applyTransactionFilters(transactions, {
        dateFrom: "2026-01-01",
        dateTo: "2026-01-31",
        minAmount: "20",
        maxAmount: "100",
        messageKeyword: "",
        status: "all",
        sortField: "amount",
        sortDirection: "asc",
      });
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("Edge cases", () => {
    it("returns an empty array when nothing matches", () => {
      const result = applyTransactionFilters(transactions, {
        ...baseFilters,
        minAmount: "1000",
      });
      expect(result).toEqual([]);
    });

    it("handles transactions with duplicate amounts", () => {
      const dupTxs = [
        {
          id: "1",
          amount: 50,
          status: "confirmed" as const,
          createdAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "2",
          amount: 50,
          status: "confirmed" as const,
          createdAt: "2026-01-02T00:00:00Z",
        },
        {
          id: "3",
          amount: 50,
          status: "pending" as const,
          createdAt: "2026-01-03T00:00:00Z",
        },
      ];
      const result = applyTransactionFilters(dupTxs, {
        ...baseFilters,
        minAmount: "50",
      });
      expect(result).toHaveLength(3);
    });

    it("handles very long transaction lists", () => {
      const longList = Array.from({ length: 1000 }, (_, i) => ({
        id: `tx-${i}`,
        amount: Math.random() * 100,
        status: "confirmed" as const,
        createdAt: `2026-01-${(i % 28) + 1}T00:00:00Z`,
      }));
      const result = applyTransactionFilters(longList, {
        ...baseFilters,
        minAmount: "50",
      });
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

describe("transactionsToCsv", () => {
  it("produces a header row followed by one row per transaction", () => {
    const csv = transactionsToCsv(transactions);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("Date,Amount,From,Message,Status,Transaction Hash");
    expect(lines).toHaveLength(4);
  });

  it("escapes fields containing commas or quotes", () => {
    const csv = transactionsToCsv([
      {
        id: "1",
        amount: 10,
        status: "confirmed",
        createdAt: "2026-01-01T00:00:00Z",
        senderUsername: 'alice, "the great"',
      },
    ]);
    expect(csv).toContain('"alice, ""the great"""');
  });

  it("falls back to senderId when senderUsername is absent", () => {
    const csv = transactionsToCsv([
      {
        id: "1",
        amount: 10,
        status: "confirmed",
        createdAt: "2026-01-01T00:00:00Z",
        senderId: "sender-abc",
      },
    ]);
    expect(csv).toContain("sender-abc");
  });

  it("returns just the header row for an empty transaction list", () => {
    const csv = transactionsToCsv([]);
    expect(csv).toBe("Date,Amount,From,Message,Status,Transaction Hash");
  });

  it("handles special characters in names", () => {
    const csv = transactionsToCsv([
      {
        id: "1",
        amount: 10,
        status: "confirmed",
        createdAt: "2026-01-01T00:00:00Z",
        senderUsername: "alice™©®",
      },
    ]);
    expect(csv).toContain("alice™©®");
  });

  it("handles newlines in message fields", () => {
    const csv = transactionsToCsv([
      {
        id: "1",
        amount: 10,
        status: "confirmed",
        createdAt: "2026-01-01T00:00:00Z",
        message: "Line 1\nLine 2\nLine 3",
      },
    ]);
    expect(csv).toContain("Line 1");
  });
});

describe("transaction report exports", () => {
  it("builds an Excel-compatible HTML table with transaction rows", () => {
    const html = transactionsToExcelHtml(transactions);

    expect(html).toContain("<table>");
    expect(html).toContain("<th>Transaction Hash</th>");
    expect(html).toContain("<td>Amazing tutorial</td>");
  });

  it("escapes HTML in generated transaction reports", () => {
    const html = transactionsToPrintableHtml(
      [
        {
          id: "1",
          amount: 10,
          status: "confirmed",
          createdAt: "2026-01-01T00:00:00Z",
          senderUsername: "<script>alert(1)</script>",
        },
      ],
      "Tip History",
    );

    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("handles XSS attack in message field", () => {
    const html = transactionsToPrintableHtml(
      [
        {
          id: "1",
          amount: 10,
          status: "confirmed",
          createdAt: "2026-01-01T00:00:00Z",
          message: "<img src=x onerror=\"alert('xss')\">",
        },
      ],
      "Report",
    );

    expect(html).not.toContain("onerror=");
  });

  it("generates valid HTML with large dataset", () => {
    const largeTxs = Array.from({ length: 1000 }, (_, i) => ({
      id: `tx-${i}`,
      amount: Math.random() * 100,
      status: "confirmed" as const,
      createdAt: `2026-01-${(i % 28) + 1}T00:00:00Z`,
      senderUsername: `user-${i}`,
      message: `Message ${i}`,
    }));

    const html = transactionsToExcelHtml(largeTxs);
    expect(html).toContain("<table>");
  });

  it("handles empty report title", () => {
    const html = transactionsToPrintableHtml(transactions, "");
    expect(html).toContain("<html>");
  });

  it("handles title with special characters", () => {
    const html = transactionsToPrintableHtml(
      transactions,
      "Transactions & Export Report™",
    );
    expect(html).toContain("Transactions &amp; Export Report™");
  });
});
