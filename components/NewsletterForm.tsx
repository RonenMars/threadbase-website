"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Link } from "@/i18n/routing";
import { track } from "@/lib/analytics";

type Status = "idle" | "sending" | "done" | "error";

export function NewsletterForm(): React.JSX.Element {
  const [status, setStatus] = useState<Status>("idle");
  const t = useTranslations("home.finalCta.newsletter");

  const schema = z.object({
    name: z.string().max(100).optional().or(z.literal("")),
    email: z.string().min(1, t("emailRequired")).email(t("emailInvalid")),
    company: z.string().optional().or(z.literal("")),
    consent: z
      .boolean()
      .refine((value) => value, { message: t("consentRequired") }),
  });
  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", company: "", consent: false },
  });

  async function onSubmit(values: FormValues): Promise<void> {
    setStatus("sending");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      setStatus(response.ok ? "done" : "error");
      if (response.ok) track("waitlist_signup", { location: "final_cta" });
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="rounded-2xl border border-(--newsletter-border) bg-(image:--newsletter-surface) p-7 text-start sm:p-8">
      <h3 className="text-xl font-semibold tracking-[-0.03em] text-primary">
        {t("heading")}
      </h3>
      <p className="mt-2 text-sm leading-6 text-secondary">{t("body")}</p>
      {status === "done" ? (
        <p className="mt-6 font-medium text-accent-strong">{t("submitted")}</p>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 flex w-full flex-col gap-4"
        >
          <input
            type="text"
            autoComplete="off"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute h-0 w-0 opacity-0"
            {...register("company")}
          />
          <input
            type="text"
            placeholder={t("namePlaceholder")}
            className="w-full rounded-xl border border-border bg-field px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent/50 focus:outline-none"
            {...register("name")}
          />
          <div className="flex flex-col gap-1.5">
            <input
              type="text"
              inputMode="email"
              dir="ltr"
              placeholder={t("placeholder")}
              aria-describedby={
                errors.email ? "newsletter-email-error" : undefined
              }
              aria-invalid={Boolean(errors.email)}
              className="w-full rounded-xl border border-border bg-field px-4 py-2.5 text-start text-sm text-primary placeholder:text-muted focus:border-accent/50 focus:outline-none aria-invalid:border-danger"
              {...register("email")}
            />
            {errors.email && (
              <p
                id="newsletter-email-error"
                role="alert"
                className="text-start text-xs text-danger"
              >
                {errors.email.message}
              </p>
            )}
          </div>
          <div className="flex flex-col items-start gap-1.5">
            <label className="flex items-start gap-2 text-start text-xs leading-5 text-muted">
              <input
                type="checkbox"
                aria-describedby={
                  errors.consent ? "newsletter-consent-error" : undefined
                }
                aria-invalid={Boolean(errors.consent)}
                className="mt-0.5 size-3.5 shrink-0 accent-accent-secondary"
                {...register("consent")}
              />
              <span>
                {t("consentBeforeLink")}{" "}
                <Link
                  className="font-medium text-accent transition-colors hover:text-accent-hover"
                  href="/privacy-policy"
                >
                  {t("consentLink")}
                </Link>
                {t("consentAfterLink")}
              </span>
            </label>
            {errors.consent && (
              <p
                id="newsletter-consent-error"
                role="alert"
                className="text-start text-xs text-danger"
              >
                {errors.consent.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full rounded-xl bg-accent-secondary px-5 py-2.5 text-sm font-semibold text-on-accent-secondary transition-colors hover:bg-accent-secondary-solid-hover disabled:opacity-60"
          >
            {status === "sending" ? t("sending") : t("button")}
          </button>
        </form>
      )}
      {status === "error" && (
        <p className="mt-3 text-sm text-danger">{t("error")}</p>
      )}
    </div>
  );
}
