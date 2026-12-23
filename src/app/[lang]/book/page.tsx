import type { Metadata } from "next";
import { Suspense } from "react";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { getDictionary, getOpeningHours, getServices, getSettings, getTransportFees } from "@/lib/data";
import { KIGALI_DISTRICTS } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/site/section";
import { BookingWizard, type WizardService } from "@/components/site/booking-wizard";

export async function generateMetadata({ params }: PageProps<"/[lang]/book">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/book", t.booking.metaTitle, t.booking.metaDescription);
}

export default async function BookPage({ params }: PageProps<"/[lang]/book">) {
  const lang = (await params).lang as Locale;
  const [t, settings, services, fees, hours] = await Promise.all([
    getDictionary(lang),
    getSettings(),
    getServices(),
    getTransportFees(),
    getOpeningHours(),
  ]);

  const list: WizardService[] = services.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: pick(s, "name", lang),
    category: pick(s.category, "name", lang),
    categorySlug: s.category.slug,
    priceRwf: s.priceRwf,
    durationMinutes: s.durationMinutes,
    homeServiceAvailable: s.homeServiceAvailable,
  }));

  return (
    <>
      <PageHero eyebrow="KEZA SPA" title={t.booking.title} sub={t.booking.subtitle} />
      <section className="container-x max-w-5xl py-14">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-charcoal" />}>
          <BookingWizard
            lang={lang}
            services={list}
            fees={fees.map((f) => ({ district: f.district, feeRwf: f.feeRwf }))}
            districts={[...KIGALI_DISTRICTS]}
            homeServiceEnabled={settings.homeServiceEnabled}
            maxDaysAhead={settings.maxDaysAhead}
            closedWeekdays={hours.filter((h) => h.closed).map((h) => h.dayOfWeek)}
            whatsapp={settings.whatsappNumber}
            currency={t.common.currency}
            t={{ booking: t.booking, validation: t.validation, common: t.common, days: t.days }}
          />
        </Suspense>
      </section>
    </>
  );
}
