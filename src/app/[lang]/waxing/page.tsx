import type { Metadata } from "next";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { CategoryPage } from "@/components/site/category-page";

export async function generateMetadata({ params }: PageProps<"/[lang]/waxing">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/waxing", t.waxing.metaTitle, t.waxing.metaDescription);
}

export default async function WaxingPage({ params }: PageProps<"/[lang]/waxing">) {
  const lang = (await params).lang as Locale;
  const t = await getDictionary(lang);
  return <CategoryPage lang={lang} slug="waxing" title={t.waxing.title} subtitle={t.waxing.subtitle} />;
}
