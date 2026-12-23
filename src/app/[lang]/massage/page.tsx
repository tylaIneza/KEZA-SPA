import type { Metadata } from "next";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { CategoryPage } from "@/components/site/category-page";

export async function generateMetadata({ params }: PageProps<"/[lang]/massage">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/massage", t.massage.metaTitle, t.massage.metaDescription);
}

export default async function MassagePage({ params }: PageProps<"/[lang]/massage">) {
  const lang = (await params).lang as Locale;
  const t = await getDictionary(lang);
  return <CategoryPage lang={lang} slug="massage" title={t.massage.title} subtitle={t.massage.subtitle} />;
}
