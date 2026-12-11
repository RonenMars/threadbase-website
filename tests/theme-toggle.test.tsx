// biome-ignore-all lint/suspicious/noDocumentCookie: the tests read and write the theme cookie directly
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/ThemeToggle";
import { THEME_COOKIE } from "@/lib/theme";
import en from "@/locales/en.json";

const labels = en.themeSwitcher;

function trigger(): HTMLElement {
  return screen.getByRole("button", { name: labels.ariaLabel });
}

beforeEach(() => {
  document.documentElement.className = "dark";
});

afterEach(() => {
  document.cookie = `${THEME_COOKIE}=; path=/; max-age=0`;
});

describe("ThemeToggle", () => {
  it("renders one labelled button and stores nothing until clicked", () => {
    render(<ThemeToggle labels={labels} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(trigger()).toBeTruthy();
    expect(document.cookie).not.toContain(THEME_COOKIE);
  });

  it.each([
    ["dark", "light"],
    ["light", "dark"],
  ])(
    "switches from %s to %s on click and stores it in a cookie",
    (from, to) => {
      document.documentElement.className = from;
      render(<ThemeToggle labels={labels} />);
      fireEvent.click(trigger());

      expect(document.cookie).toContain(`${THEME_COOKIE}=${to}`);
      expect(document.documentElement).toHaveClass(to);
      expect(document.documentElement).not.toHaveClass(from);
    },
  );

  it("switches back on a second click", () => {
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(trigger());
    fireEvent.click(trigger());

    expect(document.documentElement).toHaveClass("dark");
    expect(document.cookie).toContain(`${THEME_COOKIE}=dark`);
  });

  it.each([
    ["dark", "true"],
    ["light", "false"],
  ])("is pressed only while the dark theme is on (%s)", (cls, pressed) => {
    document.documentElement.className = cls;
    render(<ThemeToggle labels={labels} />);
    expect(trigger()).toHaveAttribute("aria-pressed", pressed);
  });

  it("updates its pressed state on click and on an outside theme change", async () => {
    render(<ThemeToggle labels={labels} />);
    fireEvent.click(trigger());
    await waitFor(() =>
      expect(trigger()).toHaveAttribute("aria-pressed", "false"),
    );

    document.documentElement.className = "dark";
    await waitFor(() =>
      expect(trigger()).toHaveAttribute("aria-pressed", "true"),
    );
  });
});
