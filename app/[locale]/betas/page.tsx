import { ClientMessages } from "@/components/ClientMessages";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BetasPage } from "@/components/BetasPage";
import { localeAlternates } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";

type PageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "metadata.routes.betas",
  });

  return {
    title: t("title"),
    description: t("description"),
    alternates: localeAlternates(locale, "/betas"),
  };
}

export default async function BetasPageRoute({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { locale } = await params;
  return (
    <ClientMessages locale={locale} include={["betas"]}>
      <BetasPage />
    </ClientMessages>
  );
}
