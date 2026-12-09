"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { saveTheme, THEME_CHOICES, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";

export type ThemeToggleLabels = {
  ariaLabel: string;
} & Record<ThemeChoice, string>;

const CHOICE_ICONS = {
  light: Sun,
  dark: Moon,
} as const;

/**
 * Compact Light / Dark control. The trigger icon follows the page's resolved
 * theme through CSS (the `light` class on <html>), so it is right on first
 * paint. The menu checks the theme the page shows, which is the OS appearance
 * until the visitor picks one.
 */
export function ThemeToggle({
  labels,
}: {
  labels: ThemeToggleLabels;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<ThemeChoice>("dark");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent): void => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={labels.ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            setChoice(
              document.documentElement.classList.contains("light")
                ? "light"
                : "dark",
            );
          }
          setOpen((prev) => !prev);
        }}
        className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-bg-secondary/85 text-secondary shadow-lg backdrop-blur transition-[border-color,color,box-shadow,transform] duration-300 ease-out hover:border-accent hover:text-primary hover:shadow-accent-glow motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
      >
        <Moon aria-hidden="true" size={18} className="in-[.light]:hidden" />
        <Sun
          aria-hidden="true"
          size={18}
          className="hidden in-[.light]:block"
        />
      </button>

      {open ? (
        <fieldset
          aria-label={labels.ariaLabel}
          className="absolute inset-e-0 z-10 mt-2 flex min-w-36 flex-col gap-1 rounded-lg border border-border bg-bg-secondary p-1 shadow-2xl"
        >
          {THEME_CHOICES.map((option) => {
            const Icon = CHOICE_ICONS[option];
            const selected = option === choice;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  saveTheme(option);
                  setChoice(option);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-start text-xs font-semibold text-muted transition-colors hover:bg-bg-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  selected && "text-accent-secondary",
                )}
              >
                <Icon aria-hidden="true" size={14} className="shrink-0" />
                <span className="flex-1">{labels[option]}</span>
                {selected ? (
                  <Check aria-hidden="true" size={14} className="shrink-0" />
                ) : null}
              </button>
            );
          })}
        </fieldset>
      ) : null}
    </div>
  );
}
