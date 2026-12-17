import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";
import "../globals.css";
import {
  defaultLocale,
  getTextDirection,
  routing,
  type Locale,
} from "@/i18n/routing";
import { Analytics } from "@/components/Analytics";
import { NavMenu } from "@/components/NavMenu";
import { ThemeScript } from "@/components/ThemeScript";
import { fontVariables } from "@/lib/fonts";
import type enMessages from "@/locales/en.json";

type LocaleLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export function generateStaticParams(): Array<{ locale: Locale }> {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({
    locale,
    namespace: "metadata.site",
  });
  const title = t("title");
  const description = t("description");

  return {
    metadataBase: new URL("https://threadbase.sh"),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "Threadbase",
      type: "website",
      locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps): Promise<React.JSX.Element> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Must precede any other next-intl server API call: anything that reads
  // request state first (getMessages) opts the whole route into dynamic
  // rendering, silently defeating generateStaticParams.
  setRequestLocale(locale);

  // Namespaces only server components read stay out of the client payload,
  // which is inlined into every page's HTML: pages.privacy alone was half of it.
  const {
    metadata: _metadata,
    pages: {
      privacy: _privacy,
      support: _support,
      solutions: _solutions,
      ...clientPages
    },
    ...clientMessages
  } = (await getMessages()) as typeof enMessages;
  const translations = { ...clientMessages, pages: clientPages };
  const tc = await getTranslations({ locale, namespace: "consent" });

  return (
    <html
      className={`font-sans ${fontVariables}`}
      dir={getTextDirection(locale)}
      lang={locale}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="bg-bg-primary font-sans text-primary antialiased">
        <NextIntlClientProvider locale={locale} messages={translations}>
          <NavMenu />
          {children}
        </NextIntlClientProvider>
        <Analytics
          privacyHref={
            locale === defaultLocale
              ? "/privacy-policy"
              : `/${locale}/privacy-policy`
          }
          text={{
            message: tc("message"),
            accept: tc("accept"),
            decline: tc("decline"),
            learnMore: tc("learnMore"),
          }}
        />
      </body>
    </html>
  );
}
