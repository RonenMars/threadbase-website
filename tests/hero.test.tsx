import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Hero } from "@/components/Hero";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import he from "@/locales/he.json";
import ru from "@/locales/ru.json";
import { renderWithIntl } from "@/tests/test-utils";

const motion = vi.hoisted(() => ({ reduced: false }));

vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motion.reduced,
}));

const originalUserAgent = navigator.userAgent;
const originalMaxTouchPoints = navigator.maxTouchPoints;

afterEach(() => {
  Object.defineProperty(navigator, "userAgent", {
    configurable: true,
    value: originalUserAgent,
  });
  Object.defineProperty(navigator, "maxTouchPoints", {
    configurable: true,
    value: originalMaxTouchPoints,
  });
});

describe("Hero", () => {
  it("renders the search-first headline and supporting copy", () => {
    renderWithIntl(<Hero />);
    const root = screen.getByRole("banner") ?? document.body;
    expect(root.textContent).toContain("Find what your agents already solved.");
    expect(root.textContent).toContain(
      "One searchable history of every coding-agent session on your machines. Approve and answer from your phone or browser.",
    );
  });

  describe("hero video", () => {
    afterEach(() => {
      document.documentElement.classList.remove("light", "dark");
      motion.reduced = false;
      vi.restoreAllMocks();
    });

    function playbackSpies() {
      const play = vi
        .spyOn(HTMLMediaElement.prototype, "play")
        .mockResolvedValue();
      const pause = vi
        .spyOn(HTMLMediaElement.prototype, "pause")
        .mockImplementation(() => {});
      return { play, pause };
    }

    it("has one described video per theme, the dark one first", () => {
      renderWithIntl(<Hero />);
      const [dark, light] = screen.getAllByLabelText("Threadbase demo");
      for (const video of [dark, light]) {
        expect(video).toHaveAccessibleDescription(
          /search by the words you remember/i,
        );
      }
      expect(dark).toHaveAttribute(
        "poster",
        "/videos/threadbase-hero-poster.jpg",
      );
      expect(light).toHaveAttribute(
        "poster",
        "/videos/threadbase-hero-light-poster.jpg",
      );
      expect(
        [...dark.querySelectorAll("source")].map((s) => s.getAttribute("src")),
      ).toEqual([
        "/videos/threadbase-hero-540.mp4",
        "/videos/threadbase-hero.mp4",
      ]);
      expect(
        [...light.querySelectorAll("source")].map((s) => s.getAttribute("src")),
      ).toEqual([
        "/videos/threadbase-hero-light-540.mp4",
        "/videos/threadbase-hero-light.mp4",
      ]);
      expect(dark).toHaveAttribute("preload", "none");
      expect(light).toHaveAttribute("preload", "none");
      expect(dark).toHaveClass("in-[.light]:hidden");
      expect(light).toHaveClass("hidden", "in-[.light]:block");
    });

    it("plays nothing under reduced motion, so the poster stays", () => {
      motion.reduced = true;
      const { play, pause } = playbackSpies();
      renderWithIntl(<Hero />);

      expect(play).not.toHaveBeenCalled();
      expect(pause).toHaveBeenCalledTimes(2);
    });

    it("plays only the video of the active theme and follows a theme change", async () => {
      const { play, pause } = playbackSpies();
      renderWithIntl(<Hero />);
      const [dark, light] = screen.getAllByLabelText("Threadbase demo");

      expect(play.mock.contexts).toEqual([dark]);
      expect(pause.mock.contexts).toEqual([light]);

      document.documentElement.classList.add("light");

      await waitFor(() => {
        expect(play.mock.contexts.at(-1)).toBe(light);
      });
      expect(pause.mock.contexts.at(-1)).toBe(dark);
    });
    describe("pause control (WCAG 2.2.2)", () => {
      const pauseButton = () =>
        screen.getByRole("button", { name: en.home.hero.pauseVideoLabel });

      it("is a keyboard-reachable toggle that pauses and resumes the playing video", () => {
        const { play, pause } = playbackSpies();
        renderWithIntl(<Hero />);
        const [dark] = screen.getAllByLabelText("Threadbase demo");
        const button = pauseButton();

        expect(button.tagName).toBe("BUTTON");
        expect(button).toHaveAttribute("aria-pressed", "false");

        pause.mockClear();
        fireEvent.click(button);
        expect(button).toHaveAttribute("aria-pressed", "true");
        expect(pause.mock.contexts).toContain(dark);

        play.mockClear();
        fireEvent.click(button);
        expect(button).toHaveAttribute("aria-pressed", "false");
        expect(play.mock.contexts).toEqual([dark]);
      });

      it("stays paused across a light/dark video swap", async () => {
        const { play, pause } = playbackSpies();
        renderWithIntl(<Hero />);
        const [dark, light] = screen.getAllByLabelText("Threadbase demo");

        fireEvent.click(pauseButton());
        play.mockClear();
        pause.mockClear();
        document.documentElement.classList.add("light");

        await waitFor(() => {
          expect(pause.mock.contexts).toEqual(
            expect.arrayContaining([dark, light]),
          );
        });
        expect(play).not.toHaveBeenCalled();
        expect(pauseButton()).toHaveAttribute("aria-pressed", "true");

        fireEvent.click(pauseButton());
        expect(play.mock.contexts).toEqual([light]);
      });

      it("is hidden by CSS under reduced motion, keeping the server markup", () => {
        motion.reduced = true;
        playbackSpies();
        renderWithIntl(<Hero />);
        expect(pauseButton()).toHaveClass("motion-reduce:hidden");
      });

      it.each([
        ["en", en],
        ["ru", ru],
        ["he", he],
        ["ar", ar],
      ])("has a translated accessible name in %s", (locale, messages) => {
        playbackSpies();
        render(
          <NextIntlClientProvider locale={locale} messages={messages}>
            <Hero />
          </NextIntlClientProvider>,
        );
        const name = messages.home.hero.pauseVideoLabel;
        expect(name).toBeTruthy();
        if (locale !== "en")
          expect(name).not.toBe(en.home.hero.pauseVideoLabel);
        expect(screen.getByRole("button", { name })).toBeInTheDocument();
      });
    });
  });

  it("renders the eyebrow", () => {
    renderWithIntl(<Hero />);
    expect(
      screen.getByText(
        /claude code, codex, and github copilot, away from your desk/i,
      ),
    ).toBeInTheDocument();
  });

  it("renders 4 platform badges", () => {
    renderWithIntl(<Hero />);
    expect(screen.getByText(/iOS · TestFlight beta/)).toBeInTheDocument();
    expect(screen.getByText(/Android · closed testing/)).toBeInTheDocument();
    expect(screen.getByText(/Web · beta/)).toBeInTheDocument();
    expect(
      screen.getByText(/macOS · Linux · Windows streamer/),
    ).toBeInTheDocument();
  });

  it("renders both CTAs", () => {
    renderWithIntl(<Hero />);
    const betaCta = screen.getByRole("button", { name: /get the app/i });
    expect(betaCta).toHaveAttribute("href", "https://app.threadbase.sh");
    const streamerCta = screen.getByRole("button", {
      name: /install the streamer/i,
    });
    expect(streamerCta).toHaveAttribute("href", "#quick-start");
  });

  it.each([
    {
      platform: "Android",
      userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9)",
      maxTouchPoints: 5,
      href: "https://threadbase.sh/android-beta",
    },
    {
      platform: "iPhone",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      maxTouchPoints: 5,
      href: "https://testflight.apple.com/join/FqdM3mFK",
    },
    {
      platform: "iPad desktop UA",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      maxTouchPoints: 5,
      href: "https://testflight.apple.com/join/FqdM3mFK",
    },
  ])(
    "routes the beta CTA for $platform",
    async ({ userAgent, maxTouchPoints, href }) => {
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        value: userAgent,
      });
      Object.defineProperty(navigator, "maxTouchPoints", {
        configurable: true,
        value: maxTouchPoints,
      });

      renderWithIntl(<Hero />);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /get the app/i }),
        ).toHaveAttribute("href", href);
      });
    },
  );

  it("does NOT render the old workflow steps or shell stages", () => {
    renderWithIntl(<Hero />);
    expect(screen.queryByText(/Decode JSONL/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Command Palette/i)).not.toBeInTheDocument();
  });
});
