import type { Metadata } from "next";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { getDictionary, getSettings } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { formatPhone } from "@/lib/phone";
import { genericMessages, whatsappLink } from "@/lib/whatsapp";
import { PageHero } from "@/components/site/section";
import { OpeningHours } from "@/components/site/hours";
import { ContactForm } from "@/components/site/contact-form";
import { ClockIcon, FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, PinIcon, TiktokIcon, WhatsAppIcon, XIcon } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return pageMetadata(l, "/contact", t.contact.metaTitle, t.contact.metaDescription);
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const lang = (await params).lang as Locale;
  const [t, s] = await Promise.all([getDictionary(lang), getSettings()]);
  const mapsQuery = s.latitude && s.longitude ? `${s.latitude},${s.longitude}` : s.mapQuery;
  const directions = s.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
  const socials = [
    { href: s.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: s.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: s.tiktokUrl, label: "TikTok", Icon: TiktokIcon },
    { href: s.xUrl, label: "X", Icon: XIcon },
  ].filter((x) => x.href);

  const items = [
    { Icon: PinIcon, label: t.contact.address, value: pick(s, "address", lang), href: directions, external: true },
    { Icon: WhatsAppIcon, label: t.contact.whatsapp, value: formatPhone(s.whatsappNumber), href: whatsappLink(s.whatsappNumber, genericMessages[lang]), external: true },
    { Icon: PhoneIcon, label: t.contact.phone, value: formatPhone(s.phoneNumber), href: `tel:+${s.phoneNumber}` },
    ...(s.email ? [{ Icon: MailIcon, label: t.contact.email, value: s.email, href: `mailto:${s.email}` }] : []),
  ];

  return (
    <>
      <PageHero eyebrow="KEZA SPA" title={t.contact.title} sub={t.contact.subtitle} />
      <section className="container-x grid gap-10 py-16 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          {items.map(({ Icon, label, value, href, external }) => (
            <a
              key={label}
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="card flex items-start gap-4 p-5 transition hover:border-gold/60"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold-light"><Icon size={20} /></span>
              <span>
                <span className="block text-xs uppercase tracking-widest text-neutral-500">{label}</span>
                <span className="mt-1 block break-words text-white">{value}</span>
              </span>
            </a>
          ))}
          <div className="card flex items-start gap-4 p-5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold-light"><ClockIcon size={20} /></span>
            <div>
              <span className="block text-xs uppercase tracking-widest text-neutral-500">{t.contact.hours}</span>
              <OpeningHours lang={lang} t={t} className="mt-1" />
            </div>
          </div>
          {socials.length > 0 && (
            <div className="card p-5">
              <p className="text-xs uppercase tracking-widest text-neutral-500">{t.contact.social}</p>
              <div className="mt-3 flex gap-2">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-mist hover:border-gold hover:text-gold-light">
                    <Icon />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <ContactForm lang={lang} t={{ contact: t.contact, validation: t.validation }} />
      </section>

      <section className="container-x pb-8">
        <div className="overflow-hidden rounded-3xl border border-line">
          <iframe
            title={`${s.businessName} — Google Maps`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(mapsQuery)}&z=15&output=embed`}
            className="h-[420px] w-full grayscale-[0.4] invert-[0.9] hue-rotate-180"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}
