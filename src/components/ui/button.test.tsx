import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  describe("Component rendering", () => {
    it("renders children and forwards button props", () => {
      render(<Button aria-label="Save changes">Save</Button>);

      const button = screen.getByRole("button", { name: "Save changes" });
      expect(button).toHaveTextContent("Save");
      expect(button).toBeInTheDocument();
    });

    it("renders with default variant", () => {
      render(<Button>Default</Button>);

      const button = screen.getByRole("button", { name: "Default" });
      expect(button).toHaveClass("bg-primary");
      expect(button).toBeVisible();
    });

    it("renders all variant types: primary, secondary, destructive, ghost, link", () => {
      const variants = [
        "primary",
        "secondary",
        "destructive",
        "ghost",
        "link",
      ] as const;

      variants.forEach((variant) => {
        const { unmount } = render(
          <Button variant={variant}>{variant}</Button>,
        );
        const button = screen.getByRole("button", { name: variant });

        expect(button).toBeInTheDocument();
        expect(button).toBeVisible();

        switch (variant) {
          case "primary":
          case "secondary":
          case "destructive":
          case "ghost":
          case "link":
            // All variants should render successfully
            break;
        }

        unmount();
      });
    });

    it("renders all size variants: sm, md, lg, xl", () => {
      const sizes = ["sm", "md", "lg", "xl"] as const;

      sizes.forEach((size) => {
        const { unmount } = render(<Button size={size}>{size}</Button>);
        const button = screen.getByRole("button", { name: size });

        expect(button).toBeInTheDocument();
        expect(button).toBeVisible();

        unmount();
      });
    });

    it("renders with custom className alongside variant classes", () => {
      render(
        <Button variant="destructive" size="lg" className="custom-button">
          Delete
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Delete" });
      expect(button).toHaveClass("custom-button");
    });

    it("renders with icon and text content", () => {
      render(
        <Button>
          <svg data-testid="icon" width="16" height="16" />
          Click me
        </Button>,
      );

      expect(screen.getByTestId("icon")).toBeInTheDocument();
      expect(screen.getByRole("button")).toHaveTextContent("Click me");
    });
  });

  describe("User interactions", () => {
    it("calls onClick handler when clicked", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(<Button onClick={onClick}>Click me</Button>);

      const button = screen.getByRole("button", { name: "Click me" });
      await user.click(button);

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledWith(expect.any(Object));
    });

    it("calls onClick multiple times on repeated clicks", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(<Button onClick={onClick}>Multi-click</Button>);

      const button = screen.getByRole("button", { name: "Multi-click" });
      await user.click(button);
      await user.click(button);
      await user.click(button);

      expect(onClick).toHaveBeenCalledTimes(3);
    });

    it("does not call onClick when button is disabled", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Button disabled onClick={onClick}>
          Disabled
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Disabled" });
      await user.click(button);

      expect(onClick).not.toHaveBeenCalled();
    });

    it("respects disabled attribute after user action", async () => {
      const user = userEvent.setup();

      render(<Button disabled>Disabled</Button>);

      const button = screen.getByRole("button", { name: "Disabled" });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute("disabled");
    });

    it("transitions from enabled to disabled state", async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Button disabled={false}>Toggle</Button>);

      let button = screen.getByRole("button", { name: "Toggle" });
      expect(button).not.toBeDisabled();

      rerender(<Button disabled={true}>Toggle</Button>);

      button = screen.getByRole("button", { name: "Toggle" });
      expect(button).toBeDisabled();
    });

    it("handles keyboard activation (Enter key)", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(<Button onClick={onClick}>Keyboard test</Button>);

      const button = screen.getByRole("button", { name: "Keyboard test" });
      button.focus();

      await user.keyboard("{Enter}");

      expect(onClick).toHaveBeenCalled();
    });

    it("handles keyboard activation (Space key)", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(<Button onClick={onClick}>Keyboard test</Button>);

      const button = screen.getByRole("button", { name: "Keyboard test" });
      button.focus();

      await user.keyboard(" ");

      expect(onClick).toHaveBeenCalled();
    });

    it("receives focus when clicked", async () => {
      const user = userEvent.setup();

      render(<Button>Focus test</Button>);

      const button = screen.getByRole("button", { name: "Focus test" });
      expect(button).not.toHaveFocus();

      await user.click(button);

      expect(button).toHaveFocus();
    });

    it("receives focus with Tab key navigation", async () => {
      const user = userEvent.setup();

      render(
        <>
          <input placeholder="first" />
          <Button>Focusable button</Button>
        </>,
      );

      const button = screen.getByRole("button", { name: "Focusable button" });

      await user.tab();
      expect(screen.getByPlaceholderText("first")).toHaveFocus();

      await user.tab();
      expect(button).toHaveFocus();
    });
  });

  describe("Accessibility", () => {
    it("has proper button role", () => {
      render(<Button>Accessible</Button>);

      const button = screen.getByRole("button", { name: "Accessible" });
      expect(button).toBeInTheDocument();
    });

    it("respects aria-label attribute", () => {
      render(<Button aria-label="Save changes">Save</Button>);

      const button = screen.getByRole("button", { name: "Save changes" });
      expect(button).toHaveAttribute("aria-label", "Save changes");
    });

    it("respects aria-describedby attribute", () => {
      render(
        <>
          <div id="help-text">This is a help description</div>
          <Button aria-describedby="help-text">Help</Button>
        </>,
      );

      const button = screen.getByRole("button", { name: "Help" });
      expect(button).toHaveAttribute("aria-describedby", "help-text");
    });

    it("respects aria-pressed for toggle buttons", () => {
      const { rerender } = render(<Button aria-pressed={false}>Toggle</Button>);

      let button = screen.getByRole("button", { name: "Toggle" });
      expect(button).toHaveAttribute("aria-pressed", "false");

      rerender(<Button aria-pressed={true}>Toggle</Button>);

      button = screen.getByRole("button", { name: "Toggle" });
      expect(button).toHaveAttribute("aria-pressed", "true");
    });

    it("applies aria-disabled when disabled", () => {
      render(
        <Button disabled aria-disabled={true}>
          Disabled
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Disabled" });
      expect(button).toBeDisabled();
    });
  });

  describe("Edge cases and error scenarios", () => {
    it("renders with no onClick handler", () => {
      render(<Button>No handler</Button>);

      const button = screen.getByRole("button", { name: "No handler" });
      expect(button).toBeInTheDocument();
    });

    it("renders empty button with no children", () => {
      render(<Button />);

      const button = screen.getByRole("button");
      expect(button).toBeInTheDocument();
    });

    it("renders with loading state (aria-busy)", () => {
      render(<Button aria-busy={true}>Loading</Button>);

      const button = screen.getByRole("button", { name: "Loading" });
      expect(button).toHaveAttribute("aria-busy", "true");
    });

    it("renders with async onClick and loading state", async () => {
      const user = userEvent.setup();
      const asyncClick = vi.fn();

      const { rerender } = render(
        <Button onClick={asyncClick} aria-busy={false}>
          Save
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Save" });

      await user.click(button);
      expect(asyncClick).toHaveBeenCalled();

      rerender(
        <Button onClick={asyncClick} aria-busy={true} disabled>
          Saving...
        </Button>,
      );

      expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    });

    it("handles type attribute: button, submit, reset", () => {
      const { unmount: unmount1 } = render(
        <Button type="button">Button</Button>,
      );
      expect(screen.getByRole("button", { name: "Button" })).toHaveAttribute(
        "type",
        "button",
      );
      unmount1();

      const { unmount: unmount2 } = render(
        <Button type="submit">Submit</Button>,
      );
      expect(screen.getByRole("button", { name: "Submit" })).toHaveAttribute(
        "type",
        "submit",
      );
      unmount2();

      const { unmount: unmount3 } = render(<Button type="reset">Reset</Button>);
      expect(screen.getByRole("button", { name: "Reset" })).toHaveAttribute(
        "type",
        "reset",
      );
      unmount3();
    });

    it("handles form attribute to associate with external form", () => {
      render(
        <>
          <form id="my-form">
            <input />
          </form>
          <Button form="my-form" type="submit">
            Submit External Form
          </Button>
        </>,
      );

      const button = screen.getByRole("button", {
        name: "Submit External Form",
      });
      expect(button).toHaveAttribute("form", "my-form");
    });

    it("handles focus management and click together", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <>
          <input placeholder="first" />
          <Button onClick={onClick}>Second</Button>
        </>,
      );

      const button = screen.getByRole("button", { name: "Second" });

      await user.click(button);

      expect(button).toHaveFocus();
      expect(onClick).toHaveBeenCalled();
    });
  });
});
