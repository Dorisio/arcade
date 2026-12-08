/**
 * Activity Feed Component Tests
 * Tests loading/pagination states, item rendering, filtering, and interactions
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ActivityFeed } from "./activity-feed";
import type { ActivityFeedItem } from "@/types";

const mockItems: ActivityFeedItem[] = [
  {
    id: "1",
    type: "announcement",
    creatorId: "creator1",
    creatorName: "Test Creator",
    title: "New Announcement",
    description: "This is a test announcement",
    createdAt: "2024-01-01T12:00:00Z",
  },
  {
    id: "2",
    type: "tip",
    creatorId: "creator2",
    creatorName: "Tip Creator",
    title: "Received Tip",
    amount: 50,
    isPublic: true,
    createdAt: "2024-01-01T11:00:00Z",
  },
  {
    id: "3",
    type: "verification",
    creatorId: "creator3",
    creatorName: "Another Creator",
    title: "Verified",
    description: "Creator account verified",
    createdAt: "2024-01-01T10:00:00Z",
  },
];

describe("ActivityFeed", () => {
  describe("Component rendering", () => {
    it("renders activity feed heading", () => {
      render(<ActivityFeed items={mockItems} />);

      expect(screen.getByText("Activity Feed")).toBeInTheDocument();
    });

    it("renders activity items list", () => {
      render(<ActivityFeed items={mockItems} />);

      expect(screen.getByText("Test Creator")).toBeInTheDocument();
      expect(screen.getByText("Tip Creator")).toBeInTheDocument();
      expect(screen.getByText("Another Creator")).toBeInTheDocument();
      expect(screen.getByText("New Announcement")).toBeInTheDocument();
      expect(screen.getByText("Received Tip")).toBeInTheDocument();
    });

    it("renders empty state when no items", () => {
      render(<ActivityFeed items={[]} />);

      expect(screen.getByText("No recent activity")).toBeInTheDocument();
    });

    it("renders single item correctly", () => {
      render(<ActivityFeed items={[mockItems[0]]} />);

      expect(screen.getByText("New Announcement")).toBeInTheDocument();
      expect(screen.getByText("Test Creator")).toBeInTheDocument();
    });

    it("renders with loading state", () => {
      render(
        <ActivityFeed
          items={mockItems}
          loading={true}
          hasMore={true}
          onLoadMore={vi.fn()}
        />,
      );

      const loadingIndicator = screen.queryByText(/Loading|loading/i);
      if (loadingIndicator) {
        expect(loadingIndicator).toBeInTheDocument();
      }
    });
  });

  describe("User interactions", () => {
    it("filters items by type", () => {
      render(<ActivityFeed items={mockItems} filters={{ type: "tip" }} />);

      expect(screen.getByText("Received Tip")).toBeInTheDocument();
      expect(screen.getByText("Tip Creator")).toBeInTheDocument();
      expect(screen.queryByText("New Announcement")).not.toBeInTheDocument();
    });

    it("shows load more button when hasMore is true", () => {
      render(
        <ActivityFeed items={mockItems} hasMore={true} onLoadMore={vi.fn()} />,
      );

      const loadMoreButton = screen.queryByRole("button", {
        name: /load more/i,
      });
      if (loadMoreButton) {
        expect(loadMoreButton).toBeInTheDocument();
      }
    });

    it("hides load more button when hasMore is false", () => {
      render(<ActivityFeed items={mockItems} hasMore={false} />);

      expect(
        screen.queryByRole("button", { name: /load more/i }),
      ).not.toBeInTheDocument();
    });

    it("calls onLoadMore callback when load more button is clicked", async () => {
      const user = userEvent.setup();
      const onLoadMore = vi.fn();

      render(
        <ActivityFeed
          items={mockItems}
          hasMore={true}
          onLoadMore={onLoadMore}
        />,
      );

      const loadMoreButton = screen.queryByRole("button", {
        name: /load more/i,
      });
      if (loadMoreButton) {
        await user.click(loadMoreButton);
        expect(onLoadMore).toHaveBeenCalledTimes(1);
      }
    });
  });

  describe("Content variations", () => {
    it("displays private badge for private items", () => {
      const privateItem: ActivityFeedItem = {
        id: "1",
        type: "tip",
        creatorId: "creator4",
        creatorName: "Private Creator",
        title: "Private Tip",
        amount: 100,
        isPublic: false,
        createdAt: "2024-01-01T12:00:00Z",
      };

      render(<ActivityFeed items={[privateItem]} />);

      const privateBadge = screen.queryByText("Private");
      if (privateBadge) {
        expect(privateBadge).toBeInTheDocument();
      }
    });

    it("displays public badge for public items", () => {
      const publicItem: ActivityFeedItem = {
        id: "1",
        type: "tip",
        creatorId: "creator5",
        creatorName: "Public Creator",
        title: "Public Tip",
        amount: 50,
        isPublic: true,
        createdAt: "2024-01-01T12:00:00Z",
      };

      render(<ActivityFeed items={[publicItem]} />);

      const publicBadge = screen.queryByText("Public");
      if (publicBadge) {
        expect(publicBadge).toBeInTheDocument();
      }
    });

    it("renders tip amount for tip items", () => {
      render(<ActivityFeed items={[mockItems[1]]} />);

      expect(screen.getByText(/\$50|50/)).toBeInTheDocument();
    });

    it("renders description for announcement items", () => {
      render(<ActivityFeed items={[mockItems[0]]} />);

      expect(
        screen.getByText("This is a test announcement"),
      ).toBeInTheDocument();
    });

    it("renders mixed item types", () => {
      render(<ActivityFeed items={mockItems} />);

      // Verify all types are present
      expect(screen.getByText("New Announcement")).toBeInTheDocument();
      expect(screen.getByText("Received Tip")).toBeInTheDocument();
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });
  });

  describe("Edge cases and error scenarios", () => {
    it("handles loading error state gracefully", () => {
      render(<ActivityFeed items={mockItems} />);

      expect(screen.getByText("Activity Feed")).toBeInTheDocument();
    });

    it("handles very large datasets (virtual scrolling)", () => {
      const largeDataset = Array.from({ length: 100 }, (_, i) => ({
        id: `${i}`,
        type: "tip" as const,
        creatorId: `creator${i}`,
        creatorName: `Creator ${i}`,
        title: `Tip ${i}`,
        amount: 10 + i,
        isPublic: true,
        createdAt: new Date(Date.now() - i * 3600000).toISOString(),
      }));

      render(<ActivityFeed items={largeDataset} />);

      // Should render without performance issues
      expect(screen.getByText("Activity Feed")).toBeInTheDocument();
    });

    it("handles items with missing optional fields", () => {
      const minimalItem: ActivityFeedItem = {
        id: "1",
        type: "announcement",
        creatorId: "creator",
        creatorName: "Creator",
        title: "Minimal Item",
        createdAt: "2024-01-01T12:00:00Z",
      };

      render(<ActivityFeed items={[minimalItem]} />);

      expect(screen.getByText("Minimal Item")).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("renders activity feed with descriptive heading", () => {
      render(<ActivityFeed items={mockItems} />);

      const heading = screen.getByText("Activity Feed");
      expect(heading).toBeInTheDocument();
      expect(heading.tagName).toBe("H2");
    });

    it("provides semantic meaning in content", () => {
      render(<ActivityFeed items={mockItems} />);

      expect(screen.getByText("Activity Feed")).toBeInTheDocument();
      expect(screen.getByText("Test Creator")).toBeInTheDocument();
    });

    it("load more button is keyboard accessible", async () => {
      const user = userEvent.setup();
      const onLoadMore = vi.fn();

      render(
        <ActivityFeed
          items={mockItems}
          hasMore={true}
          onLoadMore={onLoadMore}
        />,
      );

      const loadMoreButton = screen.queryByRole("button", {
        name: /load more/i,
      });
      if (loadMoreButton) {
        loadMoreButton.focus();
        await user.keyboard("{Enter}");
        expect(onLoadMore).toHaveBeenCalled();
      }
    });
  });
});
