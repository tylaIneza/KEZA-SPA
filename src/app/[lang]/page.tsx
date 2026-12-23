import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { getDictionary, getGallery, getOpeningHours, getServices, getSettings, getTestimonials } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { jsonLd, localBusinessJsonLd } from "@/lib/structured-data";
import { whatsappLink, genericMessages } from "@/lib/whatsapp";
import { ServiceCard } from "@/components/site/service-card";
import { SectionHeading } from "@/components/site/section";
import { isOpen24h } from "@/lib/format";
import { OpenChatButton } from "@/components/site/live-chat";
import { OpeningHours } from "@/components/site/hours";
import {
  ArrowRight, ClockIcon, HomeIcon, HotelIcon, PinIcon, ShieldIcon, SparkleIcon, StarIcon, TagIcon, WhatsAppIcon,
} from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/", t.seo.homeTitle, t.seo.homeDescription, true);
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang = raw as Locale;
  const [t, settings, services, gallery, testimonials, hours] = await Promise.all([
    getDictionary(lang),
    getSettings(),
    getServices(),
    getGallery(),
    getTestimonials(),
    getOpeningHours(),
  ]);

  const massage = services.filter((s) => s.category.slug === "massage");
  const waxing = services.filter((s) => s.category.slug === "waxing");
  // Featured services first, then the rest, so the grids are always full rows
  const featuredFirst = <T extends { featured: boolean }>(list: T[]) => [...list.filter((s) => s.featured), ...list.filter((s) => !s.featured)];
  const featuredMassage = featuredFirst(massage).slice(0, 6);
  const featuredWaxing = featuredFirst(waxing).slice(0, 4);
  const featuredPhotos = gallery.filter((g) => g.featured);
  const photos = (featuredPhotos.length ? featuredPhotos : gallery).slice(0, 6);
  const heroPhoto = photos[0];
  const reviews = testimonials.filter((r) => r.language === lang || testimonials.length <= 3).slice(0, 3);
  const tagline = pick(settings, "tagline", lang);
  const whyIcons = [ShieldIcon, TagIcon, ClockIcon, HomeIcon];

  const ld = localBusinessJsonLd(
    settings,
    hours,
    services.map((s) => ({ name: s.nameEn, price: s.priceRwf })),
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />

      {/* ── Hero ── */}
      <section className="hero-bg grain relative -mt-[72px] overflow-hidden pt-[72px]">
        {heroPhoto && (
          <>
            <Image src={heroPhoto.url} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
          </>
        )}
        <div className="container-x relative grid min-h-[min(calc(100svh-72px),820px)] items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <p className="eyebrow reveal">{t.home.eyebrow}</p>
            <h1 className="h-display reveal reveal-delay-1 mt-5 text-[3.1rem] sm:text-7xl xl:text-[5.4rem]">
              {tagline.replace(/\.$/, "").split(/,\s*/).map((part, i, arr) => (
                <span key={i} className={i === arr.length - 1 ? "block text-gold-gradient" : "block"}>
                  {part}
                  {i < arr.length - 1 ? "," : ""}
                </span>
              ))}
            </h1>
            <p className="reveal reveal-delay-2 mt-7 max-w-xl text-lg leading-relaxed text-neutral-300">{t.home.subtitle}</p>
            <div className="reveal reveal-delay-3 mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={`/${lang}/book`} className="btn-gold">
                {t.nav.book} <ArrowRight size={17} />
              </Link>
              <a href={whatsappLink(settings.whatsappNumber, genericMessages[lang])} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <WhatsAppIcon size={18} /> {t.common.whatsapp}
              </a>
              <OpenChatButton label={t.chat.open} className="btn-outline cursor-pointer" />
            </div>
            <div className="reveal reveal-delay-3 mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-mist">
              <span className="inline-flex items-center gap-2"><PinIcon size={16} className="text-gold" /> Kicukiro, Kigali</span>
              <span className="inline-flex items-center gap-2"><ClockIcon size={16} className="text-gold" /> {isOpen24h(hours) ? t.common.open24 : t.common.openDaily}</span>
              <span className="inline-flex items-center gap-2"><HomeIcon size={16} className="text-gold" /> {t.nav.homeService}</span>
            </div>
          </div>

          {!heroPhoto && (
            <div className="reveal reveal-delay-2 relative mx-auto hidden aspect-square w-full max-w-md lg:block">
              <div className="glow-pulse absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(214,165,42,0.35),transparent_65%)]" />
              <div className="relative h-full w-full overflow-hidden rounded-full border-[3px] border-gold/80 shadow-[0_0_80px_-20px_rgba(245,199,94,0.6)]">
                <Image src="/brand/spa-still.webp" alt="Rolled towels, massage stones and candles at KEZA SPA" fill priority sizes="28rem" className="object-cover" />
              </div>
              <div className="absolute -bottom-2 left-1/2 w-max -translate-x-1/2 rounded-full border border-gold/50 bg-ink/90 px-5 py-2 text-xs uppercase tracking-[0.3em] text-gold-light backdrop-blur">
                Massage & Wellness
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Introduction ── */}
      <section className="container-x grid gap-12 py-24 lg:grid-cols-2 lg:items-center">
        <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <Image src={settings.logoUrl ?? "/brand/logo.png"} alt={`${settings.businessName} — ${settings.businessCategory}`} width={920} height={444} className="h-auto w-full max-w-md" />
        </div>
        <div>
          <SectionHeading eyebrow="KEZA SPA" title={t.home.introTitle} />
          <p className="mt-6 text-[1.05rem] leading-relaxed text-neutral-300">{t.home.introBody}</p>
          <Link href={`/${lang}/about`} className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-gold-light hover:gap-3 transition-all">
            {t.nav.about} <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ── Featured massage ── */}
      <section className="border-y border-line bg-charcoal/40 py-24">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow={t.nav.massage} title={t.home.featuredMassage} sub={t.home.featuredMassageSub} />
            <Link href={`/${lang}/massage`} className="btn-outline self-start md:self-auto">{t.common.viewAll} <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredMassage.map((s) => <ServiceCard key={s.id} s={s} lang={lang} t={t} />)}
          </div>
        </div>
      </section>

      {/* ── Featured waxing ── */}
      {featuredWaxing.length > 0 && (
        <section className="container-x py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow={t.nav.waxing} title={t.home.featuredWaxing} sub={t.home.featuredWaxingSub} />
            <Link href={`/${lang}/waxing`} className="btn-outline self-start md:self-auto">{t.common.viewAll} <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredWaxing.map((s) => <ServiceCard key={s.id} s={s} lang={lang} t={t} compact />)}
          </div>
          <div className="mt-10 text-center">
            <Link href={`/${lang}/menu`} className="btn-ghost">{t.common.viewMenu} <ArrowRight size={16} /></Link>
          </div>
        </section>
      )}

      {/* ── Home service ── */}
      {settings.homeServiceEnabled && (
        <section className="relative overflow-hidden border-y border-gold/25">
          <div className="absolute inset-0 bg-[radial-gradient(50rem_24rem_at_80%_50%,rgba(214,165,42,0.18),transparent_70%)]" />
          <div className="container-x relative grid gap-10 py-24 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="eyebrow">{t.nav.homeService}</p>
              <h2 className="h-display mt-3 text-4xl sm:text-5xl">{t.home.homeTitle}</h2>
              <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-neutral-300">{t.home.homeBody}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={`/${lang}/book?location=HOME`} className="btn-gold">{t.home.homeCta} <ArrowRight size={16} /></Link>
                <Link href={`/${lang}/home-service`} className="btn-outline">{t.nav.homeService}</Link>
              </div>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {[HomeIcon, HotelIcon, PinIcon].map((Icon, i) => (
                <li key={i} className="card p-6">
                  <Icon size={26} className="text-gold" />
                  <p className="mt-4 font-display text-xl text-white">{t.homeService.where[i].title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{t.homeService.where[i].body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Why choose us ── */}
      <section className="container-x py-24">
        <SectionHeading eyebrow="KEZA SPA" title={t.home.whyTitle} center />
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.why.map((w, i) => {
            const Icon = whyIcons[i] ?? SparkleIcon;
            return (
              <li key={i} className="card p-7 text-center">
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold-light">
                  <Icon size={24} />
                </span>
                <h3 className="mt-5 font-display text-2xl text-white">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{w.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Gallery (shown once the owner uploads photos) ── */}
      {photos.length > 0 && (
        <section className="border-y border-line bg-charcoal/40 py-24">
          <div className="container-x">
            <SectionHeading eyebrow={t.nav.home} title={t.home.galleryTitle} sub={t.home.gallerySub} center />
            <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {photos.map((p, i) => (
                <figure key={p.id} className={`relative overflow-hidden rounded-2xl bg-ink ${i === 0 ? "col-span-2 row-span-2 aspect-square lg:col-span-2" : "aspect-square"}`}>
                  <Image
                    src={p.url}
                    alt={pick(p, "caption", lang) || "KEZA SPA"}
                    fill
                    sizes={i === 0 ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, 50vw"}
                    className="object-cover transition duration-700 hover:scale-[1.03]"
                  />
                  {pick(p, "caption", lang) && (
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-4 text-sm text-neutral-200">
                      {pick(p, "caption", lang)}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Testimonials (only real, admin-published reviews) ── */}
      {reviews.length > 0 && (
        <section className="container-x py-24">
          <SectionHeading eyebrow="KEZA SPA" title={t.home.testimonialsTitle} center />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <blockquote key={r.id} className="card flex flex-col p-7">
                <div className="flex gap-1 text-gold" aria-label={`${r.rating}/5`}>
                  {Array.from({ length: r.rating }, (_, i) => <StarIcon key={i} />)}
                </div>
                <p className="mt-4 flex-1 font-display text-xl leading-snug text-white">“{r.text}”</p>
                <footer className="mt-6 text-sm text-gold-light">— {r.name}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* ── Location & hours ── */}
      <section className="container-x py-24">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-charcoal lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <p className="eyebrow">{t.home.visitTitle}</p>
            <h2 className="h-display mt-3 text-4xl">{settings.businessName}</h2>
            <p className="mt-4 leading-relaxed text-mist">{t.home.visitBody}</p>
            <dl className="mt-8 space-y-6">
              <div className="flex gap-4">
                <PinIcon size={22} className="mt-0.5 shrink-0 text-gold" />
                <div>
                  <dt className="text-xs uppercase tracking-widest text-neutral-500">{t.contact.address}</dt>
                  <dd className="mt-1 text-white">{pick(settings, "address", lang)}</dd>
                </div>
              </div>
              <div className="flex gap-4">
                <ClockIcon size={22} className="mt-0.5 shrink-0 text-gold" />
                <div>
                  <dt className="text-xs uppercase tracking-widest text-neutral-500">{t.contact.hours}</dt>
                  <dd className="mt-1"><OpeningHours lang={lang} t={t} /></dd>
                </div>
              </div>
            </dl>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a
                href={settings.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.mapQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
              >
                <PinIcon size={17} /> {t.contact.directions}
              </a>
              <Link href={`/${lang}/contact`} className="btn-ghost">{t.nav.contact} <ArrowRight size={16} /></Link>
            </div>
          </div>
          <div className="relative min-h-72 bg-ink">
            <Image src="/brand/spa-still.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-transparent to-transparent lg:from-charcoal/80" />
          </div>
        </div>
      </section>

      {/* ── Contact CTA ── */}
      <section className="container-x pb-8">
        <div className="relative overflow-hidden rounded-3xl border border-gold/30 px-8 py-16 text-center sm:px-16">
          <div className="absolute inset-0 bg-[radial-gradient(40rem_20rem_at_50%_0%,rgba(214,165,42,0.22),transparent_70%)]" />
          <div className="relative">
            <h2 className="h-display text-4xl sm:text-5xl">{t.home.contactTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-mist">{t.home.contactBody}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={`/${lang}/book`} className="btn-gold">{t.nav.book} <ArrowRight size={16} /></Link>
              <a href={whatsappLink(settings.whatsappNumber, genericMessages[lang])} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <WhatsAppIcon size={18} /> {t.common.chatWhatsapp}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
