import { ClientMessages } from "@/components/ClientMessages";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FocusedBeta } from "@/components/FocusedLanding/Beta";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "metadata.routes.lpBeta",
  });
  return {
    title: t("title"),
    description: t("description"),
    robots: { index: false, follow: false },
  };
}

export default async function FocusedBetaRoute({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { locale } = await params;
  return (
    <ClientMessages locale={locale} include={["lp", "betas"]}>
      <FocusedBeta />
    </ClientMessages>
  );
}
