import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuickStart } from "@/components/QuickStart";
import { renderWithIntl } from "@/tests/test-utils";

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ track }));

describe("QuickStart", () => {
  beforeEach(() => track.mockClear());

  it("renders the single code block with the new heading", () => {
    renderWithIntl(<QuickStart />);
    expect(
      screen.getByRole("heading", {
        name: "Get the streamer running in under a minute.",
      }),
    ).toBeInTheDocument();
  });

  it("renders the brew install line", () => {
    renderWithIntl(<QuickStart />);
    expect(screen.getByText(/brew install tb-streamer/)).toBeInTheDocument();
  });

  it("renders Linux, Windows, Android, and web inline links below the code block", () => {
    renderWithIntl(<QuickStart />);
    expect(screen.getByRole("link", { name: /^linux$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /^windows$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /android.*closed beta/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /web app.*beta/i }),
    ).toHaveAttribute("href", "/betas");
  });

  it("does NOT render the platform tab bar", () => {
    renderWithIntl(<QuickStart />);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("keeps the setup summary accurate without an E2EE transport claim", () => {
    renderWithIntl(<QuickStart />);
    expect(
      screen.getByRole("heading", {
        name: /run the streamer.*pair your phone/i,
      }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/end-to-end encrypted/i);
  });

  it("copies the commands without comments and reports install_command_copy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderWithIntl(<QuickStart />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(track).toHaveBeenCalledTimes(1));
    expect(track).toHaveBeenCalledWith("install_command_copy", {
      command: "quick_start",
    });
    const copied = writeText.mock.calls[0]?.[0] as string;
    expect(copied).toContain("brew install tb-streamer");
    expect(copied).not.toMatch(/^#/m);
    expect(copied).not.toMatch(/^$/m);
  });

  it("does not report a copy the browser refused", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.assign(navigator, { clipboard: { writeText } });
    renderWithIntl(<QuickStart />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(track).not.toHaveBeenCalled();
  });
});
