"use client";

import { Button } from "@/components/ui/button";
import { setConsent } from "@/lib/consent";

export type ConsentText = {
  message: string;
  accept: string;
  decline: string;
  learnMore: string;
};

export function ConsentBanner({
  text,
  privacyHref,
}: {
  text: ConsentText;
  privacyHref: string;
}): React.JSX.Element {
  return (
    <section
      aria-label={text.message}
      className="fixed inset-x-4 bottom-4 z-70 rounded-2xl border border-border bg-bg-secondary/95 p-5 shadow-2xl backdrop-blur sm:inset-x-auto sm:inset-s-4 sm:max-w-md"
    >
      <p className="text-sm leading-6 text-secondary">
        {text.message}{" "}
        <a
          href={privacyHref}
          className="text-accent underline-offset-4 hover:underline"
        >
          {text.learnMore}
        </a>
      </p>
      <div className="mt-4 flex gap-3">
        <Button size="sm" onClick={() => setConsent("granted")}>
          {text.accept}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setConsent("denied")}
        >
          {text.decline}
        </Button>
      </div>
    </section>
  );
}
