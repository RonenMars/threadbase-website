// biome-ignore-all lint/suspicious/noDocumentCookie: the tests read and write the theme cookie directly
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/ThemeToggle";
import { THEME_COOKIE } from "@/lib/theme";
import en from "@/locales/en.json";

const labels = en.themeSwitcher;

function open(): HTMLElement {
  const trigger = screen.getByRole("button", { name: labels.ariaLabel });
  fireEvent.click(trigger);
  return trigger;
}

beforeEach(() => {
  document.documentElement.className = "dark";
});

afterEach(() => {
  document.cookie = `${THEME_COOKIE}=; path=/; max-age=0`;
});

describe("ThemeToggle", () => {
  it("renders one labelled trigger and keeps the menu closed", () => {
    render(<ThemeToggle labels={labels} />);
    const trigger = screen.getByRole("button", { name: labels.ariaLabel });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
  });

  it("offers only Light and Dark", () => {
    render(<ThemeToggle labels={labels} />);
    open();
    expect(screen.getByRole("button", { name: labels.light })).toBeTruthy();
    expect(screen.getByRole("button", { name: labels.dark })).toBeTruthy();
    expect(screen.queryByText(/system/i)).toBeNull();
  });

  it.each([
    ["dark", "dark", "light"],
    ["light", "light", "dark"],
  ])(
    "checks the theme the page shows (%s), with nothing stored",
    (cls, on, off) => {
      document.documentElement.className = cls;
      render(<ThemeToggle labels={labels} />);
      open();
      expect(
        screen.getByRole("button", { name: labels[on as "light" | "dark"] }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: labels[off as "light" | "dark"] }),
      ).toHaveAttribute("aria-pressed", "false");
      expect(document.cookie).not.toContain(THEME_COOKIE);
    },
  );

  it("applies and stores a choice in a cookie, then closes and refocuses the trigger", () => {
    render(<ThemeToggle labels={labels} />);
    const trigger = open();
    fireEvent.click(screen.getByRole("button", { name: labels.light }));

    expect(document.cookie).toContain(`${THEME_COOKIE}=light`);
    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<ThemeToggle labels={labels} />);
    const trigger = open();
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("closes when the pointer goes down outside", () => {
    render(<ThemeToggle labels={labels} />);
    open();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
  });
});
