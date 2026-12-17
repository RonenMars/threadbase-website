import { ClientMessages } from "@/components/ClientMessages";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AndroidBeta } from "@/components/AndroidBeta";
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
    namespace: "metadata.routes.androidBeta",
  });

  return {
    title: t("title"),
    description: t("description"),
    alternates: localeAlternates(locale, "/android-beta"),
  };
}

export default async function AndroidBetaPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { locale } = await params;
  return (
    <ClientMessages locale={locale} include={["androidBeta"]}>
      <AndroidBeta />
    </ClientMessages>
  );
}
