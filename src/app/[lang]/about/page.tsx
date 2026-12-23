import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/site/section";
import { ArrowRight, CheckIcon } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/about", t.about.metaTitle, t.about.metaDescription);
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const lang = (await params).lang as Locale;
  const t = await getDictionary(lang);
  const a = t.about;

  return (
    <>
      <PageHero eyebrow="KEZA SPA" title={a.title} sub={a.subtitle} />
      <section className="container-x grid gap-14 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <p className="font-display text-3xl leading-snug text-white sm:text-[2.4rem]">{a.intro}</p>
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-full border-[3px] border-gold/70">
          <Image src="/brand/spa-still.webp" alt="Towels, massage stones and candles" fill sizes="24rem" className="object-cover" />
        </div>
      </section>

      <section className="border-y border-line bg-charcoal/40 py-20">
        <div className="container-x grid gap-6 md:grid-cols-2">
          {[
            [a.missionTitle, a.mission],
            [a.experienceTitle, a.experience],
            [a.philosophyTitle, a.philosophy],
          ].map(([title, body]) => (
            <article key={title} className="card p-8">
              <h2 className="font-display text-3xl text-gold-gradient">{title}</h2>
              <p className="mt-4 leading-relaxed text-neutral-300">{body}</p>
            </article>
          ))}
          <article className="card p-8">
            <h2 className="font-display text-3xl text-gold-gradient">{a.standardsTitle}</h2>
            <ul className="mt-4 space-y-3">
              {a.standards.map((s) => (
                <li key={s} className="flex gap-3 text-neutral-300">
                  <CheckIcon size={18} className="mt-1 shrink-0 text-gold" /> {s}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="container-x py-20 text-center">
        <Link href={`/${lang}/book`} className="btn-gold">{t.nav.book} <ArrowRight size={16} /></Link>
      </section>
    </>
  );
}
