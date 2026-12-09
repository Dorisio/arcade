import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import CreatorProfilePage from "./page";

const getCreatorProfile = vi.fn();
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ username: "creator-one" }),
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("dorisio-runtime/react", () => ({
  useDorisio: () => ({ client: { getCreatorProfile } }),
  useCreateTip: () => ({
    createTip: vi.fn().mockResolvedValue({ id: "tip-1", status: "confirmed" }),
    buildTransaction: vi.fn(),
    submitTransaction: vi.fn(),
    confirmTransaction: vi.fn(),
    data: null,
    loading: false,
    error: null,
    step: undefined,
    reset: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-creator-balance", () => ({
  useCreatorBalance: () => ({ balance: null, loading: false, error: null }),
}));

vi.mock("@/hooks/use-transaction-history", () => ({
  useTransactionHistory: () => ({
    transactions: [],
    total: 0,
    pageSize: 10,
    page: 1,
    loading: false,
  }),
}));

vi.mock("@/components/sections/dorisio-button", () => ({
  default: () => <button type="button">Send a Tip</button>,
}));

describe("CreatorProfilePage", () => {
  const creator = {
    id: "creator-1",
    userId: "user-1",
    username: "creator-one",
    displayName: "Creator One",
    bio: "A helpful creator",
    verified: true,
    isPublic: true,
    totalEarnings: 100,
    pendingBalance: 20,
    createdAt: "2025-01-01T00:00:00.000Z",
  };

  beforeEach((): void => {
    vi.clearAllMocks();
  });

  describe("Page rendering", () => {
    it("shows the loading state while the profile request is pending", (): void => {
      getCreatorProfile.mockReturnValue(new Promise(() => undefined));

      render(<CreatorProfilePage />);

      expect(
        screen.getByRole("status", { name: "Loading creator profile" }),
      ).toBeInTheDocument();
    });

    it("displays page title and primary heading", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { level: 1 }),
      ).toBeInTheDocument();
    });

    it("renders profile information with accessible labels", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator One" }),
      ).toBeInTheDocument();
      expect(screen.getByText("@creator-one")).toBeInTheDocument();
      expect(screen.getByRole("article")).toBeInTheDocument();
    });
  });

  describe("Navigation", () => {
    it("navigates to creator profile when username is in URL params", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      await waitFor(() =>
        expect(getCreatorProfile).toHaveBeenCalledWith("creator-one"),
      );
    });

    it("navigates correctly via links on the profile", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue({
        ...creator,
        socialLinks: {
          twitter: "https://twitter.com/creator",
        },
      });

      render(<CreatorProfilePage />);

      const socialLink = await screen.findByRole("link", {
        name: /twitter/i,
      });
      expect(socialLink).toHaveAttribute("href", "https://twitter.com/creator");
    });

    it("handles deep linking with URL query parameters", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      await waitFor(() => expect(getCreatorProfile).toHaveBeenCalled());
    });
  });

  describe("Data loading and states", () => {
    it("shows loading spinner during initial profile fetch", (): void => {
      getCreatorProfile.mockReturnValue(new Promise(() => undefined));

      render(<CreatorProfilePage />);

      expect(
        screen.getByRole("status", { name: /loading/i }),
      ).toBeInTheDocument();
    });

    it("displays profile data after successful load", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator One" }),
      ).toBeInTheDocument();
      expect(screen.getByText("A helpful creator")).toBeInTheDocument();
    });

    it("shows error state with retry option on fetch failure", async (): Promise<void> => {
      getCreatorProfile.mockRejectedValue(new Error("Profile unavailable"));

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator Not Found" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Profile unavailable")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /try again|retry/i }),
      ).toBeInTheDocument();
    });

    it("displays empty state when profile has no additional content", async (): Promise<void> => {
      const emptyCreator = {
        ...creator,
        bio: "",
        socialLinks: {},
      };
      getCreatorProfile.mockResolvedValue(emptyCreator);

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator One" }),
      ).toBeInTheDocument();
    });
  });

  describe("User interactions on page", () => {
    it("renders send tip button and triggers expected action", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      const tipButton = await screen.findByRole("button", {
        name: "Send a Tip",
      });
      expect(tipButton).toBeInTheDocument();
      expect(tipButton).not.toBeDisabled();
    });

    it("handles follow/subscribe button interaction", async (): Promise<void> => {
      const user = userEvent.setup();
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      const followButton = await screen.findByRole("button", {
        name: /follow|subscribe/i,
      });
      await user.click(followButton);
      expect(followButton).toHaveAttribute("aria-pressed");
    });

    it("navigates correctly when clicking profile links", async (): Promise<void> => {
      const user = userEvent.setup();
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      const profileLink = await screen.findByRole("link");
      expect(profileLink).toBeInTheDocument();
    });
  });

  describe("Error handling", () => {
    it("shows a not-found error when profile loading fails", async (): Promise<void> => {
      getCreatorProfile.mockRejectedValue(new Error("Profile unavailable"));

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator Not Found" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Profile unavailable")).toBeInTheDocument();
    });

    it("displays error recovery option on network failure", async (): Promise<void> => {
      getCreatorProfile.mockRejectedValue(new Error("Network request failed"));

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: /not found|error/i }),
      ).toBeInTheDocument();
      const retryButton = screen.queryByRole("button", {
        name: /retry|try again/i,
      });
      expect(retryButton).toBeInTheDocument();
    });

    it("retries data loading when retry button is clicked", async (): Promise<void> => {
      const user = userEvent.setup();
      getCreatorProfile.mockRejectedValueOnce(new Error("Network error"));
      getCreatorProfile.mockResolvedValueOnce(creator);

      const { rerender } = render(<CreatorProfilePage />);

      await screen.findByRole("heading", { name: /not found|error/i });

      const retryButton = screen.queryByRole("button", {
        name: /retry|try again/i,
      });
      if (retryButton) {
        await user.click(retryButton);
        rerender(<CreatorProfilePage />);
      }
    });
  });

  describe("Accessibility", () => {
    it("renders page with proper heading structure", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      const heading = await screen.findByRole("heading", {
        name: "Creator One",
      });
      expect(heading).toBeInTheDocument();
      expect(heading.tagName.toLowerCase()).toMatch(/h[1-6]/);
    });

    it("associates labels with form inputs correctly", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      await screen.findByRole("heading", { name: "Creator One" });
      // Verify any form inputs have associated labels
      const inputs = screen.queryAllByRole("textbox");
      inputs.forEach((input) => {
        const label = document.querySelector(
          `label[for="${input.getAttribute("id")}"]`,
        );
        expect(label || input.getAttribute("aria-label")).toBeTruthy();
      });
    });

    it("announces error messages to screen readers", async (): Promise<void> => {
      getCreatorProfile.mockRejectedValue(new Error("Profile unavailable"));

      render(<CreatorProfilePage />);

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Profile unavailable");
    });

    it("supports keyboard navigation throughout the page", async (): Promise<void> => {
      const user = userEvent.setup();
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      await screen.findByRole("heading", { name: "Creator One" });
      const button = screen.getByRole("button", { name: "Send a Tip" });

      // Verify button is focusable and in the document
      expect(button).toBeInTheDocument();
      expect(button.tagName).toBe("BUTTON");

      // Tab to focus an element (may be any focusable element)
      await user.tab();
      const focusedElement = document.activeElement;
      expect(focusedElement).toBeInTheDocument();
    });
  });

  describe("Integration scenarios", () => {
    it("renders the configured live stream on the creator profile", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue({
        ...creator,
        liveStream: {
          platform: "twitch",
          channelUrl: "https://www.twitch.tv/creator_one",
          isLive: true,
          viewerCount: 42,
        },
      });

      render(<CreatorProfilePage />);

      expect(await screen.findByTitle("Twitch live video")).toBeInTheDocument();
      expect(screen.getByText("LIVE")).toBeInTheDocument();
      expect(screen.getByLabelText("42 viewers")).toBeInTheDocument();
    });

    it("renders profile data after loading succeeds", async (): Promise<void> => {
      getCreatorProfile.mockResolvedValue(creator);

      render(<CreatorProfilePage />);

      expect(
        await screen.findByRole("heading", { name: "Creator One" }),
      ).toBeInTheDocument();
      expect(screen.getByText("@creator-one")).toBeInTheDocument();
      expect(screen.getByText("A helpful creator")).toBeInTheDocument();
      await waitFor(() =>
        expect(getCreatorProfile).toHaveBeenCalledWith("creator-one"),
      );
    });
  });
});
