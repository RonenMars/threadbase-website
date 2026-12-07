import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/ThemeToggle";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import en from "@/locales/en.json";

const labels = en.themeSwitcher;

function stubMatchMedia(prefersDark: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches: prefersDark }));
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "dark";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ThemeToggle", () => {
  it("renders one labelled trigger and keeps the menu closed", () => {
    render(<ThemeToggle labels={labels} />);
    const trigger = screen.getByRole("button", { name: labels.ariaLabel });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
  });

  it("lists Light, Dark and System, with the system choice pressed by default", () => {
    stubMatchMedia(true);
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: labels.ariaLabel }));

    expect(screen.getByRole("button", { name: labels.light })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: labels.dark })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: labels.system })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("reflects a stored choice when opened", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: labels.ariaLabel }));
    expect(screen.getByRole("button", { name: labels.light })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("applies and persists a choice, then closes and refocuses the trigger", () => {
    stubMatchMedia(true);
    render(<ThemeToggle labels={labels} />);
    const trigger = screen.getByRole("button", { name: labels.ariaLabel });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: labels.light }));

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("choosing System clears the stored choice and follows the OS", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    stubMatchMedia(true);
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: labels.ariaLabel }));
    fireEvent.click(screen.getByRole("button", { name: labels.system }));

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<ThemeToggle labels={labels} />);
    const trigger = screen.getByRole("button", { name: labels.ariaLabel });
    fireEvent.click(trigger);
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("closes when the pointer goes down outside", () => {
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: labels.ariaLabel }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("button", { name: labels.light })).toBeNull();
  });
});
