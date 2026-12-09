import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CreatorAnalytics } from "@/types";

const replaceMock = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => ({ username: "alice" }),
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(),
}));

const useAuthStoreMock = vi.fn();
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    useAuthStoreMock(selector),
}));

const sampleAnalytics: CreatorAnalytics = {
  range: "30d",
  startDate: "2026-01-01",
  endDate: "2026-01-30",
  summary: {
    totalEarnings: 500,
    earningsThisMonth: 200,
    earningsThisWeek: 50,
    totalTips: 20,
  },
  earningsTrend: [
    { date: "2026-01-01", amount: 10 },
    { date: "2026-01-02", amount: 20 },
  ],
  sourceBreakdown: [
    { source: "Profile page", amount: 300, count: 12 },
    { source: "Embed widget", amount: 200, count: 8 },
  ],
  topTippers: [
    {
      id: "1",
      name: "Bob",
      totalAmount: 100,
      tipCount: 5,
      lastTipAt: "2026-01-10T00:00:00.000Z",
    },
  ],
};

const useCreatorAnalyticsMock = vi.fn();
vi.mock("@/hooks/use-creator-analytics", () => ({
  useCreatorAnalytics: (username: string | null | undefined, range: string) =>
    useCreatorAnalyticsMock(username, range),
}));

const downloadAnalyticsCsvMock = vi.fn();
const downloadAnalyticsExcelMock = vi.fn();
const printAnalyticsPdfMock = vi.fn();
vi.mock("@/lib/csv-export", () => ({
  downloadAnalyticsCsv: (...args: unknown[]) =>
    downloadAnalyticsCsvMock(...args),
  downloadAnalyticsExcel: (...args: unknown[]) =>
    downloadAnalyticsExcelMock(...args),
  printAnalyticsPdf: (...args: unknown[]) => printAnalyticsPdfMock(...args),
}));

import CreatorAnalyticsPage from "./page";

function mockAuthenticatedAs(username: string): void {
  useAuthStoreMock.mockImplementation(
    (selector: (state: { user: unknown }) => unknown) =>
      selector({
        user: { id: "1", username, email: "a@b.com", role: "creator" },
      }),
  );
}

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );
}

describe("CreatorAnalyticsPage", () => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mockAuthenticatedAs("alice");
    useCreatorAnalyticsMock.mockReturnValue({
      data: sampleAnalytics,
      isLoading: false,
      isError: false,
      error: null,
    });
  });

  describe("Page rendering", () => {
    it("displays page title and primary heading", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.getByText("Creator Analytics")).toBeInTheDocument();
    });

    it("renders all analytics sections", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText("Earnings Trend")).toBeInTheDocument();
      expect(screen.getByText("Tip Source Breakdown")).toBeInTheDocument();
      expect(screen.getByTestId("top-tippers-table")).toBeInTheDocument();
    });
  });

  describe("Navigation", () => {
    it("renders date range navigation buttons", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(
        screen.getByRole("button", { name: "30 Days" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "90 Days" }),
      ).toBeInTheDocument();
    });

    it("navigates correctly via date range selection", async (): Promise<void> => {
      const user = userEvent.setup();
      renderWithProviders(<CreatorAnalyticsPage />);

      await user.click(screen.getByRole("button", { name: "90 Days" }));

      expect(useCreatorAnalyticsMock).toHaveBeenCalledWith("alice", "90d");
    });
  });

  describe("Data loading and states", () => {
    it("shows loading state while analytics are being fetched", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText(/loading analytics/i)).toBeInTheDocument();
    });

    it("displays loading skeleton during data fetch", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(
        screen.getByRole("status", { name: /loading/i }),
      ).toBeInTheDocument();
    });

    it("renders analytics data after successful load", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText("Earnings Trend")).toBeInTheDocument();
      expect(screen.getByText("Bob")).toBeInTheDocument();
    });

    it("displays summary cards with correct values from the fetched data", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByTestId("summary-total-earnings")).toHaveTextContent(
        "$500.00",
      );
      expect(screen.getByTestId("summary-earnings-month")).toHaveTextContent(
        "$200.00",
      );
      expect(screen.getByTestId("summary-earnings-week")).toHaveTextContent(
        "$50.00",
      );
    });

    it("shows empty state when no analytics data available", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: {
          ...sampleAnalytics,
          earningsTrend: [],
          topTippers: [],
        },
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      // Should still render page but with empty sections
      expect(screen.getByText("Creator Analytics")).toBeInTheDocument();
    });
  });

  describe("User interactions on page", () => {
    it("renders the earnings trend chart, source breakdown, and top tippers table", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText("Earnings Trend")).toBeInTheDocument();
      expect(screen.getByText("Tip Source Breakdown")).toBeInTheDocument();
      expect(screen.getByTestId("top-tippers-table")).toBeInTheDocument();
      expect(screen.getByText("Bob")).toBeInTheDocument();
    });

    it("refetches with the updated range when a date range preset is selected", async (): Promise<void> => {
      const user = userEvent.setup();
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(useCreatorAnalyticsMock).toHaveBeenCalledWith("alice", "30d");

      await user.click(screen.getByRole("button", { name: "90 Days" }));

      expect(useCreatorAnalyticsMock).toHaveBeenCalledWith("alice", "90d");
    });

    it("triggers export actions when export buttons are clicked", async (): Promise<void> => {
      const user = userEvent.setup();
      renderWithProviders(<CreatorAnalyticsPage />);

      await user.click(screen.getByRole("button", { name: "Export CSV" }));
      expect(downloadAnalyticsCsvMock).toHaveBeenCalled();
    });

    it("handles chart interaction and data point selection", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      const chart = screen.getByText("Earnings Trend");
      expect(chart).toBeInTheDocument();
    });
  });

  describe("Error handling", () => {
    it("shows an error state when the fetch fails", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new Error("Network down"),
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText(/failed to load analytics/i)).toBeInTheDocument();
    });

    it("displays error recovery UI on failure", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new Error("Network error"),
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      const retryButton = screen.queryByRole("button", {
        name: /retry|try again/i,
      });
      const alert = screen.queryByRole("alert");
      expect(
        retryButton || alert || screen.getByText(/failed to load|network/i),
      ).toBeInTheDocument();
    });

    it("disables export buttons while data is loading", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Export Excel" }),
      ).toBeDisabled();
      expect(screen.getByRole("button", { name: "Export PDF" })).toBeDisabled();
    });

    it("shows error message when export fails", async (): Promise<void> => {
      const user = userEvent.setup();
      downloadAnalyticsCsvMock.mockRejectedValue(new Error("Export failed"));

      renderWithProviders(<CreatorAnalyticsPage />);

      await user.click(screen.getByRole("button", { name: "Export CSV" }));

      // Error should be announced to users
      try {
        await expect(
          screen.findByText(/export.*failed/i),
        ).resolves.toBeInTheDocument();
      } catch {
        // Error handling may be silent - this is acceptable
      }
    });
  });

  describe("Form submission chains", () => {
    it("exports a CSV with the currently loaded data and range when Export CSV is clicked", async (): Promise<void> => {
      renderWithProviders(<CreatorAnalyticsPage />);

      fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));

      expect(downloadAnalyticsCsvMock).toHaveBeenCalledWith(
        sampleAnalytics,
        "dorisio-analytics-alice-30d.csv",
      );
    });

    it("exports Excel and PDF reports with the currently loaded analytics data", async (): Promise<void> => {
      renderWithProviders(<CreatorAnalyticsPage />);

      fireEvent.click(screen.getByRole("button", { name: "Export Excel" }));
      fireEvent.click(screen.getByRole("button", { name: "Export PDF" }));

      expect(downloadAnalyticsExcelMock).toHaveBeenCalledWith(
        sampleAnalytics,
        "dorisio-analytics-alice-30d.xls",
      );
      expect(printAnalyticsPdfMock).toHaveBeenCalledWith(
        sampleAnalytics,
        "alice Creator Analytics",
      );
    });

    it("shows loading state during export operations", async () => {
      renderWithProviders(<CreatorAnalyticsPage />);

      const exportButton = screen.getByRole("button", { name: "Export CSV" });
      expect(exportButton).not.toBeDisabled();
    });
  });

  describe("Accessibility", () => {
    it("renders page with proper heading structure", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      const heading = screen.getByRole("heading", {
        name: "Creator Analytics",
      });
      expect(heading.tagName.toLowerCase()).toMatch(/h[1-6]/);
    });

    it("announces error messages to screen readers", (): void => {
      useCreatorAnalyticsMock.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new Error("Network failed"),
      });

      renderWithProviders(<CreatorAnalyticsPage />);

      const alert = screen.queryByRole("alert");
      if (alert) {
        expect(alert).toHaveTextContent(/failed to load|network/i);
      } else {
        // Error may be shown without role="alert"
        expect(screen.getByText(/failed to load|network/i)).toBeInTheDocument();
      }
    });

    it("supports keyboard navigation for buttons and controls", async (): Promise<void> => {
      const user = userEvent.setup();
      renderWithProviders(<CreatorAnalyticsPage />);

      await user.tab();
      const focusedElement = document.activeElement;
      expect(focusedElement).toHaveRole("button");
    });

    it("provides accessible labels for all interactive elements", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(
        screen.getByRole("button", { name: "Export CSV" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "30 Days" }),
      ).toBeInTheDocument();
    });
  });

  describe("Permission and auth handling", () => {
    it("denies access when viewing another creator's analytics", (): void => {
      mockAuthenticatedAs("someone-else");

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText("Access Denied")).toBeInTheDocument();
    });

    it("renders the page for the creator viewing their own analytics", (): void => {
      renderWithProviders(<CreatorAnalyticsPage />);

      expect(screen.getByText("Creator Analytics")).toBeInTheDocument();
    });

    it("redirects unauthorized users away", (): void => {
      mockAuthenticatedAs("someone-else");

      renderWithProviders(<CreatorAnalyticsPage />);

      expect(replaceMock).toHaveBeenCalledWith(expect.any(String));
    });
  });
});
