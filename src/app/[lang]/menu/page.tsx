import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { getCategories, getDictionary, getServices } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/site/section";
import { MenuViewer } from "@/components/site/menu-viewer";
import { ServiceRow } from "@/components/site/service-card";
import { ArrowRight } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/menu">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/menu", t.menu.metaTitle, t.menu.metaDescription);
}

export default async function MenuPage({ params }: PageProps<"/[lang]/menu">) {
  const lang = (await params).lang as Locale;
  const [t, services, categories] = await Promise.all([getDictionary(lang), getServices(), getCategories()]);

  return (
    <>
      <PageHero eyebrow="KEZA SPA" title={t.menu.title} sub={t.menu.subtitle} />
      <section className="container-x grid gap-14 py-16 lg:grid-cols-[minmax(0,480px)_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <MenuViewer
            src="/menu/keza-spa-menu.jpg"
            alt={t.menu.imageAlt}
            enlargeLabel={t.menu.enlarge}
            downloadLabel={t.menu.download}
            closeLabel={t.menu.close}
          />
        </div>

        <div>
          <h2 className="h-display text-4xl">{t.menu.onlineTitle}</h2>
          <p className="mt-2 text-mist">{t.menu.onlineSub}</p>
          <nav aria-label={t.menu.onlineTitle} className="mt-6 flex flex-wrap gap-2">
            {categories.map((c) => (
              <a key={c.id} href={`#${c.slug}`} className="rounded-full border border-line px-4 py-2 text-sm text-neutral-200 transition hover:border-gold hover:text-gold-light">
                {pick(c, "name", lang)}
              </a>
            ))}
          </nav>

          {categories.map((c) => {
            const list = services.filter((s) => s.categoryId === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id} id={c.slug} className="mt-12 scroll-mt-28">
                <h3 className="font-display text-3xl text-gold-gradient">{pick(c, "name", lang)}</h3>
                <div className="mt-3">
                  {list.map((s) => <ServiceRow key={s.id} s={s} lang={lang} t={t} />)}
                </div>
              </section>
            );
          })}

          <div className="mt-12 flex flex-col gap-3 sm:flex-row">
            <Link href={`/${lang}/book`} className="btn-gold">{t.nav.book} <ArrowRight size={16} /></Link>
            <Link href={`/${lang}/home-service`} className="btn-outline">{t.nav.homeService}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
