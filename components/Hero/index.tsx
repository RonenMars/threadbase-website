"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { HeroContent } from "@/lib/content";
import { track } from "@/lib/analytics";
import { getHeroContent } from "@/lib/translated-content";
import { GlitchTitle } from "./GlitchTitle";

interface HeroProps {
  hero?: HeroContent;
}

type HeroVideoTheme = "dark" | "light";

// One pre-rendered video per theme. The theme class is set before first paint, so CSS picks the visible one with no
// flash. Only the visible one loads and plays (`preload="none"`, and `play()` starts the load): a hidden video would still download.
const HERO_VIDEOS: ReadonlyArray<{
  theme: HeroVideoTheme;
  base: string;
  visibility: string;
}> = [
  {
    theme: "dark",
    base: "/videos/threadbase-hero",
    visibility: "in-[.light]:hidden",
  },
  {
    theme: "light",
    base: "/videos/threadbase-hero-light",
    visibility: "hidden in-[.light]:block",
  },
];

function detectPlatform(): "ios" | "android" | "desktop" {
  if (typeof navigator === "undefined") return "desktop";
  if (/android/i.test(navigator.userAgent)) return "android";

  const matchesIosMobileUa = /iPad|iPhone|iPod/i.test(navigator.userAgent);
  const matchesIpadDesktopUa =
    /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;

  return matchesIosMobileUa || matchesIpadDesktopUa ? "ios" : "desktop";
}

export function Hero({ hero: heroProp }: HeroProps): React.JSX.Element {
  const tHero = useTranslations("home.hero");
  const hero = heroProp ?? getHeroContent(tHero);
  const reducedMotion = useReducedMotion();
  const videoRefs = useRef<Record<HeroVideoTheme, HTMLVideoElement | null>>({
    dark: null,
    light: null,
  });
  // One paused state for both theme videos, so a theme swap keeps it.
  const [paused, setPaused] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">(
    "desktop",
  );
  const primaryCta = hero.ctas.find((cta) => cta.variant === "primary");
  const primaryCtaHref =
    platform === "android"
      ? "https://threadbase.sh/android-beta"
      : platform === "ios"
        ? (primaryCta?.href ?? "https://testflight.apple.com/join/FqdM3mFK")
        : "https://threadbase.sh/betas";

  // Reduced motion: nothing plays, the poster stays. Paused (WCAG 2.2.2): the same.
  useEffect(() => {
    const root = document.documentElement;
    const syncPlayback = () => {
      const active: HeroVideoTheme = root.classList.contains("light")
        ? "light"
        : "dark";
      for (const { theme } of HERO_VIDEOS) {
        const video = videoRefs.current[theme];
        if (!video) continue;
        if (theme === active && !reducedMotion && !paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    };

    syncPlayback();
    const observer = new MutationObserver(syncPlayback);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
    };
  }, [reducedMotion, paused]);

  useEffect(() => {
    const platformFrame = window.requestAnimationFrame(() => {
      setPlatform(detectPlatform());
    });

    return () => {
      window.cancelAnimationFrame(platformFrame);
    };
  }, []);

  return (
    <motion.section
      animate="visible"
      role="banner"
      aria-labelledby="hero-headline"
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16 sm:px-8 sm:py-28 lg:px-10 lg:py-32"
      initial={false}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.2,
          },
        },
      }}
    >
      <div
        className="hero-mesh absolute inset-0 opacity-90"
        aria-hidden="true"
      />
      <div
        className="floating-orb motion-preset-float-sm absolute -left-32 top-24 h-64 w-64 rounded-full orb-blue blur-3xl"
        aria-hidden="true"
      />
      <div
        className="floating-orb motion-preset-float-sm absolute -right-24 top-16 h-56 w-56 rounded-full orb-amber blur-3xl"
        aria-hidden="true"
      />

      {/* First in DOM so Tab reaches it before the CTAs scroll the page and fade it out. */}
      <a
        aria-label={tHero("scrollCueLabel")}
        className="hero-scroll-cue fixed bottom-7 left-1/2 z-20 -ml-6.5 size-13 items-center justify-center rounded-full"
        href="#features"
      >
        <ChevronDown aria-hidden="true" className="size-5.5" strokeWidth={2} />
      </a>

      <div className="container-shell relative z-10 flex flex-col items-center gap-7 text-center sm:gap-10">
        <motion.div
          className="flex flex-col items-center gap-4"
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          <Badge className="section-kicker" variant="secondary">
            {hero.eyebrow}
          </Badge>
        </motion.div>
        <motion.div
          className="max-w-5xl"
          variants={{
            hidden: { opacity: 0, y: 24 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          <GlitchTitle
            text={hero.headline}
            className="glitch-title text-balance text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-6xl lg:text-7xl"
          />
        </motion.div>
        {hero.subheadline ? (
          <motion.p
            className="mx-auto max-w-3xl text-base leading-7 text-secondary sm:text-xl sm:leading-8"
            variants={{
              hidden: { opacity: 0, y: 24 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
              },
            }}
          >
            {hero.subheadline}
          </motion.p>
        ) : null}

        <motion.div
          className="flex w-full flex-col items-center gap-6"
          variants={{
            hidden: { opacity: 0, y: 24 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          <div className="hero-video relative mx-auto w-[min(100%,48rem,85svh)]">
            {HERO_VIDEOS.map(({ theme, base, visibility }) => (
              <video
                aria-describedby="hero-video-description"
                aria-label={hero.videoLabel}
                className={`aspect-square h-auto w-full rounded-2xl border border-border-strong shadow-2xl ${visibility}`}
                height={1080}
                key={theme}
                loop
                muted
                playsInline
                poster={`${base}-poster.jpg`}
                preload="none"
                ref={(video) => {
                  videoRefs.current[theme] = video;
                }}
                width={1080}
              >
                <source
                  media="(max-width: 640px)"
                  src={`${base}-540.mp4`}
                  type="video/mp4"
                />
                <source src={`${base}.mp4`} type="video/mp4" />
              </video>
            ))}
            {/* Always rendered: useReducedMotion is null on the server, so a
                conditional would break hydration. CSS hides it where nothing plays. */}
            <button
              type="button"
              aria-label={tHero("pauseVideoLabel")}
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className="absolute bottom-3 inset-e-3 inline-flex motion-reduce:hidden size-10 items-center justify-center rounded-full border border-border bg-bg-secondary/85 text-secondary shadow-lg backdrop-blur transition-[border-color,color] duration-300 ease-out hover:border-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
            >
              {paused ? (
                <Play aria-hidden="true" size={18} />
              ) : (
                <Pause aria-hidden="true" size={18} />
              )}
            </button>
          </div>
          <p className="sr-only" id="hero-video-description">
            {hero.videoDescription}
          </p>
        </motion.div>

        <motion.ul
          className="hero-rise flex flex-wrap items-center justify-center gap-3"
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          {hero.badges.map((badge) => (
            <li key={badge.label}>
              <Badge variant="neutral">{badge.label}</Badge>
            </li>
          ))}
        </motion.ul>

        <motion.div
          className="hero-rise flex flex-col items-center justify-center gap-3 sm:flex-row"
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          <Button
            render={<Link href={primaryCtaHref} />}
            onClick={() =>
              track("cta_click", { cta: "primary", location: "hero" })
            }
            nativeButton={false}
            className="min-w-50"
            size="lg"
            variant="primary"
          >
            {hero.primaryButtonLabel}
          </Button>
          {hero.ctas.map((cta) =>
            cta.variant === "outline" ? (
              <Button
                key={cta.label}
                render={<Link href={cta.href} />}
                nativeButton={false}
                className="min-w-50"
                size="lg"
                variant="outline"
              >
                {cta.label}
              </Button>
            ) : null,
          )}
        </motion.div>
      </div>
    </motion.section>
  );
}
