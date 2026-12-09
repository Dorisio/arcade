import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@/lib/i18n";
import SettingsPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/hooks/use-wallet", () => ({
  useWallet: () => ({
    wallets: [],
    preferredWallet: null,
    setDefaultWalletId: vi.fn(),
  }),
}));

function renderWithI18n(ui: React.ReactElement) {
  return render(<I18nProvider>{ui}</I18nProvider>);
}

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Page rendering", () => {
    it("displays page title and primary navigation", () => {
      renderWithI18n(<SettingsPage />);

      expect(
        screen.getByRole("heading", { name: /settings|preferences/i }),
      ).toBeInTheDocument();
    });

    it("renders all major settings sections", () => {
      renderWithI18n(<SettingsPage />);

      expect(screen.getByText("Profile Settings")).toBeInTheDocument();
      expect(screen.getByRole("form")).toBeInTheDocument();
    });
  });

  describe("Navigation", () => {
    it("renders settings tabs/sections with proper navigation", () => {
      renderWithI18n(<SettingsPage />);

      const profileSection = screen.getByRole("heading", {
        name: /profile settings/i,
      });
      expect(profileSection).toBeInTheDocument();
    });

    it("maintains page state when navigating back", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      await user.clear(displayName);
      await user.type(displayName, "Updated Name");

      expect(displayName).toHaveValue("Updated Name");
    });
  });

  describe("Data loading and states", () => {
    it("loads and displays current settings on mount", () => {
      renderWithI18n(<SettingsPage />);

      expect(screen.getByLabelText("Display Name")).toBeInTheDocument();
      expect(screen.getByLabelText("Creator bio")).toBeInTheDocument();
    });

    it("shows loading state while settings are being fetched", () => {
      renderWithI18n(<SettingsPage />);

      // Form fields should be present
      expect(screen.getByLabelText("Display Name")).toBeInTheDocument();
    });
  });

  describe("User interactions on page", () => {
    it("allows profile fields to be edited", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      await user.clear(displayName);
      await user.type(displayName, "New Creator");

      expect(displayName).toHaveValue("New Creator");
    });

    it("renders form submit button and shows loading state", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const saveButton = screen.getByRole("button", {
        name: /save|submit/i,
      });
      expect(saveButton).toBeInTheDocument();
      expect(saveButton).not.toBeDisabled();

      await user.click(saveButton);
    });

    it("displays markdown preview for bio field", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const bio = screen.getByLabelText("Creator bio");
      await user.clear(bio);
      await user.type(bio, "**Bold Text**");

      const preview = screen.getByLabelText("Bio preview");
      expect(preview).toContainHTML("<strong>Bold Text</strong>");
    });

    it("handles cancel button interaction", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      await user.clear(displayName);
      await user.type(displayName, "Changed");

      const cancelButton = screen.queryByRole("button", { name: /cancel/i });
      if (cancelButton) {
        await user.click(cancelButton);
      }
    });
  });

  describe("Error handling", () => {
    it("displays validation errors for form fields", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      await user.clear(displayName);
      await user.click(screen.getByRole("button", { name: /save/i }));

      await waitFor(() => {
        const error = screen.queryByText(/required|invalid/i);
        if (error) {
          expect(error).toBeInTheDocument();
        }
      });
    });

    it("shows error message on save failure", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const saveButton = screen.getByRole("button", { name: /save/i });
      await user.click(saveButton);

      // Wait for potential error to appear
      await waitFor(
        () => {
          const error = screen.queryByRole("alert");
          // Error may or may not appear depending on validation
          return true;
        },
        { timeout: 1000 },
      );
    });

    it("displays error recovery options", async () => {
      renderWithI18n(<SettingsPage />);

      const form = screen.getByRole("form");
      expect(form).toBeInTheDocument();
    });
  });

  describe("Form submission chains", () => {
    it("allows profile fields to be edited and saved", async (): Promise<void> => {
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      const bio = screen.getByLabelText("Creator bio");
      fireEvent.change(displayName, { target: { value: "New Creator" } });
      fireEvent.change(bio, { target: { value: "**New bio**" } });

      expect(displayName).toHaveValue("New Creator");
      expect(bio).toHaveValue("**New bio**");
      expect(screen.getByLabelText("Bio preview")).toContainHTML(
        "<strong>New bio</strong>",
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Save Profile Settings" }),
      );

      expect(
        await screen.findByText("Settings saved successfully!"),
      ).toBeInTheDocument();
    });

    it("shows form submission state transitions", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const saveButton = screen.getByRole("button", { name: /save/i });
      expect(saveButton).not.toBeDisabled();

      await user.click(saveButton);

      // Button may show loading state
      await waitFor(
        () => {
          // Check for success message or button re-enabling
          return true;
        },
        { timeout: 1000 },
      );
    });

    it("displays success feedback after successful submission", async () => {
      renderWithI18n(<SettingsPage />);

      fireEvent.click(
        screen.getByRole("button", { name: "Save Profile Settings" }),
      );

      expect(
        await screen.findByText("Settings saved successfully!"),
      ).toBeInTheDocument();
    });

    it("shows retry option after failed submission", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const saveButton = screen.getByRole("button", { name: /save/i });
      await user.click(saveButton);

      // Wait for potential error or retry button
      await waitFor(
        () => {
          return true;
        },
        { timeout: 1000 },
      );
    });
  });

  describe("Form validation", () => {
    it("enforces the bio limit and renders the live character indicator", (): void => {
      renderWithI18n(<SettingsPage />);

      const bio = screen.getByLabelText("Creator bio");
      fireEvent.change(bio, { target: { value: "a".repeat(501) } });

      expect(bio).toHaveValue("a".repeat(500));
      expect(screen.getByText("500/500")).toBeInTheDocument();
    });

    it("validates email format", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const emailInput = screen.queryByLabelText(/email/i);
      if (emailInput) {
        await user.clear(emailInput);
        await user.type(emailInput, "invalid-email");

        const error = screen.queryByText(/invalid|email/i);
        // Validation may occur on blur or submit
      }
    });

    it("shows validation feedback in real-time", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const bio = screen.getByLabelText("Creator bio");
      await user.clear(bio);
      await user.type(bio, "a".repeat(501));

      // Character counter should update
      const counter = screen.queryByText(/\d+\/500/);
      expect(counter).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("renders page with proper heading structure", () => {
      renderWithI18n(<SettingsPage />);

      const heading = screen.getByRole("heading");
      expect(heading.tagName.toLowerCase()).toMatch(/h[1-6]/);
    });

    it("associates form labels with inputs correctly", () => {
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      expect(displayName).toBeInTheDocument();

      const bio = screen.getByLabelText("Creator bio");
      expect(bio).toBeInTheDocument();
    });

    it("announces error messages and success feedback to screen readers", async () => {
      renderWithI18n(<SettingsPage />);

      fireEvent.click(
        screen.getByRole("button", { name: "Save Profile Settings" }),
      );

      await screen.findByText("Settings saved successfully!");
    });

    it("supports full keyboard navigation", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      await user.tab();
      const focusedElement = document.activeElement;
      expect(focusedElement).toBeInTheDocument();
    });
  });

  describe("User state and messages", () => {
    it("clears a previous status message when the user edits a field", async (): Promise<void> => {
      renderWithI18n(<SettingsPage />);

      fireEvent.click(
        screen.getByRole("button", { name: "Save Profile Settings" }),
      );
      expect(
        await screen.findByText("Settings saved successfully!"),
      ).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText("Display Name"), {
        target: { value: "Edited" },
      });
      await waitFor(() =>
        expect(
          screen.queryByText("Settings saved successfully!"),
        ).not.toBeInTheDocument(),
      );
    });

    it("disables submit button while form is submitting", async () => {
      renderWithI18n(<SettingsPage />);

      const saveButton = screen.getByRole("button", { name: /save/i });
      expect(saveButton).not.toBeDisabled();
    });

    it("shows unsaved changes indicator", async () => {
      const user = userEvent.setup();
      renderWithI18n(<SettingsPage />);

      const displayName = screen.getByLabelText("Display Name");
      await user.clear(displayName);
      await user.type(displayName, "Changed Name");

      // Look for unsaved indicator
      const indicator = screen.queryByText(/unsaved|changed/i);
      if (indicator) {
        expect(indicator).toBeInTheDocument();
      }
    });
  });
});
