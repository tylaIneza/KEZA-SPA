"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { whatsappLink } from "@/lib/whatsapp";
import { CloseIcon, MenuIcon, WhatsAppIcon } from "@/components/icons";
import { LanguageSwitcher } from "./language-switcher";
import { trackEvent } from "./tracker";

type Props = { lang: Locale; nav: Dictionary["nav"]; whatsapp: string; whatsappLabel: string; business: { name: string; category: string; logoUrl: string | null } };

export function SiteHeader({ lang, nav, whatsapp, whatsappLabel, business }: Props) {
  const pathname = usePathname();
  // The menu belongs to the page it was opened on, so navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    { href: `/${lang}/massage`, label: nav.massage },
    { href: `/${lang}/waxing`, label: nav.waxing },
    { href: `/${lang}/menu`, label: nav.menu },
    { href: `/${lang}/home-service`, label: nav.homeService },
    { href: `/${lang}/about`, label: nav.about },
    { href: `/${lang}/contact`, label: nav.contact },
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-500 ${
        scrolled || open ? "border-b border-line/80 bg-ink/90 backdrop-blur-xl" : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link href={`/${lang}`} className="flex items-center gap-3" aria-label={`${business.name} — ${nav.home}`}>
          <Image src={business.logoUrl ?? "/brand/emblem.png"} alt="" width={56} height={30} priority className="h-8 w-auto max-w-24 object-contain" />
          <span className="leading-none">
            <span className="block font-display text-[1.45rem] font-semibold tracking-[0.12em] text-gold-gradient">{business.name}</span>
            <span className="mt-0.5 block text-[0.58rem] uppercase tracking-[0.34em] text-mist">{business.category}</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`relative text-[0.9rem] tracking-wide transition-colors hover:text-gold-light ${
                isActive(l.href) ? "text-gold-light" : "text-neutral-300"
              }`}
            >
              {l.label}
              {isActive(l.href) && <span className="absolute -bottom-1.5 left-0 right-0 mx-auto h-px w-5 bg-gold" />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher lang={lang} label={nav.language} />
          <a
            href={whatsappLink(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("WHATSAPP_CLICK")}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-line text-gold-light transition hover:border-gold sm:inline-flex"
            aria-label={whatsappLabel}
          >
            <WhatsAppIcon size={18} />
          </a>
          <Link href={`/${lang}/book`} className="btn-gold hidden !min-h-10 !px-5 md:inline-flex">
            {nav.book}
          </Link>
          <button
            type="button"
            onClick={() => setOpenOn(open ? null : pathname)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-white lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? nav.closeMenu : nav.openMenu}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-ink lg:hidden">
          <nav aria-label="Mobile" className="container-x flex flex-col py-6">
            <Link href={`/${lang}`} className="border-b border-line/60 py-4 font-display text-2xl text-white">
              {nav.home}
            </Link>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`border-b border-line/60 py-4 font-display text-2xl ${isActive(l.href) ? "text-gold-light" : "text-white"}`}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-8 grid gap-3">
              <Link href={`/${lang}/book`} className="btn-gold w-full">
                {nav.book}
              </Link>
              <a
                href={whatsappLink(whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("WHATSAPP_CLICK")}
                className="btn-outline w-full"
              >
                <WhatsAppIcon size={18} /> {whatsappLabel}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
