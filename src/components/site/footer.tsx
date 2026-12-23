import Image from "next/image";
import Link from "next/link";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import type { Settings } from "@/lib/data";
import { formatPhone } from "@/lib/phone";
import { whatsappLink } from "@/lib/whatsapp";
import { FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, PinIcon, TiktokIcon, WhatsAppIcon, XIcon } from "@/components/icons";
import { OpeningHours } from "./hours";
import { CurrentYear } from "./current-year";

export function SiteFooter({ lang, t, settings }: { lang: Locale; t: Dictionary; settings: Settings }) {
  const socials = [
    { href: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: settings.tiktokUrl, label: "TikTok", Icon: TiktokIcon },
    { href: settings.xUrl, label: "X", Icon: XIcon },
  ].filter((s) => s.href);

  return (
    <footer className="relative mt-24 border-t border-line bg-[#060606]">
      <div className="gold-rule absolute inset-x-0 top-0" />
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Image src={settings.logoUrl ?? "/brand/logo.png"} alt={settings.businessName} width={230} height={115} className="h-auto w-48" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-mist">{t.footer.about}</p>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-mist transition hover:border-gold hover:text-gold-light"
                >
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="eyebrow">{t.footer.explore}</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {[
              [`/${lang}`, t.nav.home],
              [`/${lang}/menu`, t.nav.menu],
              [`/${lang}/about`, t.nav.about],
              [`/${lang}/contact`, t.nav.contact],
              [`/${lang}/book`, t.nav.book],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-neutral-300 transition hover:text-gold-light">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow">{t.footer.services}</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {[
              [`/${lang}/massage`, t.nav.massage],
              [`/${lang}/waxing`, t.nav.waxing],
              [`/${lang}/home-service`, t.nav.homeService],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-neutral-300 transition hover:text-gold-light">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow">{t.footer.visit}</h2>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex gap-3">
              <PinIcon size={18} className="mt-0.5 shrink-0 text-gold" />
              <span className="text-neutral-300">{pick(settings, "address", lang)}</span>
            </li>
            <li className="flex gap-3">
              <WhatsAppIcon size={18} className="mt-0.5 shrink-0 text-gold" />
              <a href={whatsappLink(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="text-neutral-300 hover:text-gold-light">
                {formatPhone(settings.whatsappNumber)}
              </a>
            </li>
            {settings.phoneNumber && settings.phoneNumber !== settings.whatsappNumber && (
              <li className="flex gap-3">
                <PhoneIcon size={18} className="mt-0.5 shrink-0 text-gold" />
                <a href={`tel:+${settings.phoneNumber}`} className="text-neutral-300 hover:text-gold-light">{formatPhone(settings.phoneNumber)}</a>
              </li>
            )}
            {settings.email && (
              <li className="flex gap-3">
                <MailIcon size={18} className="mt-0.5 shrink-0 text-gold" />
                <a href={`mailto:${settings.email}`} className="break-all text-neutral-300 hover:text-gold-light">{settings.email}</a>
              </li>
            )}
            <li className="flex gap-3 text-sm">
              <span className="mt-0.5 w-[18px] shrink-0" />
              <OpeningHours lang={lang} t={t} />
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line/70">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-neutral-500 sm:flex-row">
          <p>
            © <CurrentYear /> {settings.businessName}. {t.footer.rights}
          </p>
          <p>kezaspa.com</p>
        </div>
      </div>
    </footer>
  );
}
