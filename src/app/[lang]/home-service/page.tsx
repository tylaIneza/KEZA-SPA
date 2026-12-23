import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { getDictionary, getServices, getSettings, getTransportFees } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { formatRwf } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { PageHero, SectionHeading } from "@/components/site/section";
import { ArrowRight, HomeIcon, HotelIcon, PinIcon, WhatsAppIcon } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/home-service">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/home-service", t.homeService.metaTitle, t.homeService.metaDescription);
}

export default async function HomeServicePage({ params }: PageProps<"/[lang]/home-service">) {
  const lang = (await params).lang as Locale;
  const [t, settings, fees, services] = await Promise.all([getDictionary(lang), getSettings(), getTransportFees(), getServices()]);
  const enabled = settings.homeServiceEnabled;
  const anyFee = fees.some((f) => f.feeRwf > 0);
  const note = pick(settings, "homeServiceNote", lang);
  const homeServices = services.filter((s) => s.homeServiceAvailable);

  return (
    <>
      <PageHero eyebrow={t.nav.homeService} title={t.homeService.title} sub={t.homeService.subtitle}>
        {enabled ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/${lang}/book?location=HOME`} className="btn-gold">{t.homeService.cta} <ArrowRight size={16} /></Link>
            <a href={whatsappLink(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="btn-outline">
              <WhatsAppIcon size={18} /> {t.common.whatsapp}
            </a>
          </div>
        ) : (
          <p className="rounded-xl border border-gold/40 bg-gold/10 px-5 py-4 text-gold-light">{t.homeService.unavailable}</p>
        )}
      </PageHero>

      <section className="container-x py-20">
        <p className="max-w-3xl font-display text-3xl leading-snug text-white sm:text-4xl">{t.homeService.intro}</p>
        {note && <p className="mt-6 max-w-3xl text-mist">{note}</p>}

        <h2 className="h-display mt-16 text-3xl">{t.homeService.whereTitle}</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {[HomeIcon, HotelIcon, PinIcon].map((Icon, i) => (
            <li key={i} className="card p-7">
              <Icon size={28} className="text-gold" />
              <h3 className="mt-5 font-display text-2xl text-white">{t.homeService.where[i].title}</h3>
              <p className="mt-2 leading-relaxed text-mist">{t.homeService.where[i].body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-line bg-charcoal/40 py-20">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading title={t.homeService.howTitle} />
            <ol className="mt-8 space-y-6">
              {t.homeService.steps.map((s, i) => (
                <li key={i} className="flex gap-5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold font-display text-lg font-semibold text-ink">{i + 1}</span>
                  <p className="pt-2 leading-relaxed text-neutral-200">{s}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="card self-start p-8">
            <h3 className="font-display text-2xl text-white">{t.homeService.transportTitle}</h3>
            <p className="mt-3 text-sm leading-relaxed text-mist">{anyFee ? t.homeService.transportNote : t.homeService.noTransport}</p>
            {anyFee && (
              <table className="mt-6 w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-neutral-500">
                    <th className="py-2 font-normal">{t.homeService.district}</th>
                    <th className="py-2 text-right font-normal">{t.homeService.fee}</th>
                  </tr>
                </thead>
                <tbody>
                  {fees.map((f) => (
                    <tr key={f.id} className="border-b border-line/60">
                      <td className="py-3 text-white">{f.district}</td>
                      <td className="py-3 text-right text-gold-light">{f.feeRwf > 0 ? formatRwf(f.feeRwf, t.common.currency) : t.homeService.free}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      {enabled && (
        <section className="container-x py-20">
          <SectionHeading title={t.menu.onlineTitle} sub={t.menu.onlineSub} />
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {homeServices.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/${lang}/book?service=${s.slug}&location=HOME`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-line bg-charcoal px-5 py-4 transition hover:border-gold/60"
                >
                  <span className="text-white">{pick(s, "name", lang)}</span>
                  <span className="shrink-0 text-sm text-gold-light">{formatRwf(s.priceRwf, t.common.currency)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
