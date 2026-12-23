import Link from "next/link";
import { pick, type Locale } from "@/i18n/config";
import { getDictionary, getServices } from "@/lib/data";
import { ServiceCard } from "./service-card";
import { PageHero } from "./section";
import { ArrowRight } from "@/components/icons";

/** Lists every active service in one category (massage, waxing, or any category the admin creates). */
export async function CategoryPage({ lang, slug, title, subtitle }: { lang: Locale; slug: string; title: string; subtitle: string }) {
  const [t, services] = await Promise.all([getDictionary(lang), getServices()]);
  const list = services.filter((s) => s.category.slug === slug);
  const catName = list[0] ? pick(list[0].category, "name", lang) : title;

  return (
    <>
      <PageHero eyebrow={catName} title={title} sub={subtitle}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/${lang}/book`} className="btn-gold">{t.nav.book} <ArrowRight size={16} /></Link>
          <Link href={`/${lang}/menu`} className="btn-outline">{t.common.viewMenu}</Link>
        </div>
      </PageHero>
      <section className="container-x py-16 sm:py-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => <ServiceCard key={s.id} s={s} lang={lang} t={t} />)}
        </div>
      </section>
    </>
  );
}
