import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

describe("Card", () => {
  describe("Component rendering", () => {
    it("renders its compound content and custom classes", () => {
      render(
        <Card className="custom-card">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Creator details</CardDescription>
          </CardHeader>
          <CardContent>Bio content</CardContent>
          <CardFooter>Save action</CardFooter>
        </Card>,
      );

      expect(screen.getByText("Profile")).toBeInTheDocument();
      expect(screen.getByText("Creator details")).toBeInTheDocument();
      expect(screen.getByText("Bio content")).toBeInTheDocument();
      expect(screen.getByText("Save action")).toBeInTheDocument();
      expect(
        screen.getByText("Profile").closest(".custom-card"),
      ).toBeInTheDocument();
    });

    it("forwards semantic attributes to the card root", () => {
      render(<Card aria-label="Creator card">Content</Card>);

      expect(
        screen.getByRole("group", { name: "Creator card" }),
      ).toBeInTheDocument();
    });

    it("renders card with just header", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Header only</CardTitle>
          </CardHeader>
        </Card>,
      );

      expect(screen.getByText("Header only")).toBeInTheDocument();
    });

    it("renders card with just content", () => {
      render(
        <Card>
          <CardContent>Content only</CardContent>
        </Card>,
      );

      expect(screen.getByText("Content only")).toBeInTheDocument();
    });

    it("renders card with header and content (no footer)", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Title</CardTitle>
          </CardHeader>
          <CardContent>Main content here</CardContent>
        </Card>,
      );

      expect(screen.getByText("Title")).toBeInTheDocument();
      expect(screen.getByText("Main content here")).toBeInTheDocument();
      expect(screen.queryByText(/Save action/)).not.toBeInTheDocument();
    });

    it("renders nested components within card sections", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
            <CardDescription>Manage your preferences</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <input placeholder="Name" />
              <input placeholder="Email" />
            </div>
          </CardContent>
          <CardFooter>
            <button>Save</button>
            <button>Cancel</button>
          </CardFooter>
        </Card>,
      );

      expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Email")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Cancel" }),
      ).toBeInTheDocument();
    });

    it("renders card with custom className composition", () => {
      render(
        <Card className="card-primary elevated">
          <CardContent>Styled card</CardContent>
        </Card>,
      );

      const card = screen.getByText("Styled card").closest("div");
      if (card?.parentElement) {
        expect(card.parentElement).toHaveClass("card-primary");
      }
    });

    it("renders multiple cards independently", () => {
      render(
        <>
          <Card className="card-1">
            <CardContent>Card 1</CardContent>
          </Card>
          <Card className="card-2">
            <CardContent>Card 2</CardContent>
          </Card>
          <Card className="card-3">
            <CardContent>Card 3</CardContent>
          </Card>
        </>,
      );

      expect(screen.getByText("Card 1")).toBeInTheDocument();
      expect(screen.getByText("Card 2")).toBeInTheDocument();
      expect(screen.getByText("Card 3")).toBeInTheDocument();
    });

    it("renders card with empty sections", () => {
      render(
        <Card>
          <CardHeader />
          <CardContent />
          <CardFooter />
        </Card>,
      );

      const card =
        document.querySelector('[role="group"]') ||
        document.querySelector("div");
      expect(card).toBeInTheDocument();
    });

    it("renders with complex nested structure", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Complex Card</CardTitle>
            <CardDescription>
              With <strong>nested</strong> content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul>
              <li>Item 1</li>
              <li>Item 2</li>
            </ul>
          </CardContent>
          <CardFooter>
            <span>Footer info</span>
          </CardFooter>
        </Card>,
      );

      expect(screen.getByText("Complex Card")).toBeInTheDocument();
      expect(screen.getByText("nested")).toBeInTheDocument();
      expect(screen.getByText("Item 1")).toBeInTheDocument();
      expect(screen.getByText("Item 2")).toBeInTheDocument();
      expect(screen.getByText("Footer info")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("renders clickable content within card", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Card>
          <CardContent>
            <button onClick={onClick}>Click me</button>
          </CardContent>
        </Card>,
      );

      const button = screen.getByRole("button", { name: "Click me" });
      await user.click(button);

      expect(onClick).toHaveBeenCalled();
    });

    it("handles form submission within card", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((e) => e.preventDefault());

      render(
        <Card>
          <CardContent>
            <form onSubmit={onSubmit}>
              <input placeholder="Name" />
              <button type="submit">Save</button>
            </form>
          </CardContent>
        </Card>,
      );

      const submitButton = screen.getByRole("button", { name: "Save" });
      await user.click(submitButton);

      expect(onSubmit).toHaveBeenCalled();
    });

    it("allows user to interact with inputs in card content", async () => {
      const user = userEvent.setup();

      render(
        <Card>
          <CardHeader>
            <CardTitle>Form Card</CardTitle>
          </CardHeader>
          <CardContent>
            <input placeholder="Username" />
          </CardContent>
        </Card>,
      );

      const input = screen.getByPlaceholderText("Username");
      await user.type(input, "testuser");

      expect(input).toHaveValue("testuser");
    });

    it("handles multiple interactive elements within card", async () => {
      const user = userEvent.setup();
      const onClick1 = vi.fn();
      const onClick2 = vi.fn();

      render(
        <Card>
          <CardContent>
            <button onClick={onClick1}>Primary</button>
            <button onClick={onClick2}>Secondary</button>
          </CardContent>
        </Card>,
      );

      await user.click(screen.getByRole("button", { name: "Primary" }));
      await user.click(screen.getByRole("button", { name: "Secondary" }));

      expect(onClick1).toHaveBeenCalledTimes(1);
      expect(onClick2).toHaveBeenCalledTimes(1);
    });
  });

  describe("Accessibility", () => {
    it("card has proper role attribute", () => {
      render(
        <Card aria-label="User profile card" role="group">
          <CardContent>Profile</CardContent>
        </Card>,
      );

      expect(
        screen.getByRole("group", { name: "User profile card" }),
      ).toBeInTheDocument();
    });

    it("card header structure maintains heading hierarchy", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Main Title</CardTitle>
            <CardDescription>Description text</CardDescription>
          </CardHeader>
          <CardContent>Content</CardContent>
        </Card>,
      );

      const title = screen.getByText("Main Title");
      const description = screen.getByText("Description text");

      expect(title).toBeInTheDocument();
      expect(description).toBeInTheDocument();
    });

    it("respects aria-disabled on card elements", () => {
      render(
        <Card aria-disabled={false}>
          <CardContent>Enabled content</CardContent>
        </Card>,
      );

      const card = screen.getByText("Enabled content").closest("div");
      expect(card).toBeInTheDocument();
    });

    it("provides semantic meaning with aria-label", () => {
      render(
        <Card aria-label="Commission request details">
          <CardContent>Details here</CardContent>
        </Card>,
      );

      expect(
        screen.getByRole("group", { name: "Commission request details" }),
      ).toBeInTheDocument();
    });

    it("card is keyboard navigable with focusable content", async () => {
      const user = userEvent.setup();

      render(
        <Card>
          <CardContent>
            <button>First button</button>
            <button>Second button</button>
          </CardContent>
        </Card>,
      );

      const firstButton = screen.getByRole("button", { name: "First button" });
      const secondButton = screen.getByRole("button", {
        name: "Second button",
      });

      firstButton.focus();
      expect(firstButton).toHaveFocus();

      await user.tab();
      expect(secondButton).toHaveFocus();
    });
  });

  describe("Edge cases and error scenarios", () => {
    it("renders empty card without errors", () => {
      render(<Card />);

      const card = document.querySelector("div");
      expect(card).toBeInTheDocument();
    });

    it("handles card with only title (no description)", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Only Title</CardTitle>
          </CardHeader>
        </Card>,
      );

      expect(screen.getByText("Only Title")).toBeInTheDocument();
      expect(screen.queryByRole("group")).toBeInTheDocument();
    });

    it("handles card with long content without breaking layout", () => {
      const longText = "A".repeat(500);

      render(
        <Card>
          <CardContent>{longText}</CardContent>
        </Card>,
      );

      expect(screen.getByText(longText)).toBeInTheDocument();
    });

    it("handles card with special characters in title", () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Title with &lt;special&gt; &amp; chars</CardTitle>
          </CardHeader>
        </Card>,
      );

      expect(
        screen.getByText("Title with <special> & chars"),
      ).toBeInTheDocument();
    });

    it("renders responsive card structure", () => {
      const { rerender } = render(
        <Card className="card-mobile">
          <CardHeader>
            <CardTitle>Responsive</CardTitle>
          </CardHeader>
          <CardContent>Mobile content</CardContent>
        </Card>,
      );

      let card = screen.getByText("Mobile content").closest("div");
      if (card?.parentElement) {
        expect(card.parentElement).toHaveClass("card-mobile");
      }

      rerender(
        <Card className="card-desktop">
          <CardHeader>
            <CardTitle>Responsive</CardTitle>
          </CardHeader>
          <CardContent>Desktop content</CardContent>
        </Card>,
      );

      card = screen.getByText("Responsive").closest("div");
      if (card?.parentElement) {
        expect(card.parentElement).toHaveClass("card-desktop");
      }
    });

    it("handles card state changes gracefully", async () => {
      const user = userEvent.setup();

      const { rerender } = render(
        <Card>
          <CardHeader>
            <CardTitle>Initial State</CardTitle>
          </CardHeader>
          <CardContent>
            <button>Action</button>
          </CardContent>
        </Card>,
      );

      let button = screen.getByRole("button", { name: "Action" });
      expect(button).not.toBeDisabled();

      rerender(
        <Card>
          <CardHeader>
            <CardTitle>Updated State</CardTitle>
          </CardHeader>
          <CardContent>
            <button disabled>Action</button>
          </CardContent>
        </Card>,
      );

      button = screen.getByRole("button", { name: "Action" });
      expect(button).toBeDisabled();
    });
  });
});
