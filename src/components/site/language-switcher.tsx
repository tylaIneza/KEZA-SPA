"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOCALE_COOKIE, localeNames, locales, localeShort, type Locale } from "@/i18n/config";
import { GlobeIcon } from "@/components/icons";

export function LanguageSwitcher({ lang, label }: { lang: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  function choose(l: Locale) {
    // eslint-disable-next-line react-hooks/immutability -- setting a cookie in an event handler
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    const rest = pathname.replace(/^\/(en|rw|fr)(?=\/|$)/, "");
    setOpen(false);
    router.push(`/${l}${rest}${window.location.search}`);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-medium tracking-widest text-neutral-200 transition hover:border-gold"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${localeNames[lang]}`}
      >
        <GlobeIcon size={15} className="text-gold" />
        {localeShort[lang]}
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-charcoal py-1 shadow-2xl">
          {locales.map((l) => (
            <li key={l} role="option" aria-selected={l === lang}>
              <button
                type="button"
                onClick={() => choose(l)}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition hover:bg-white/5 ${
                  l === lang ? "text-gold-light" : "text-neutral-200"
                }`}
              >
                {localeNames[l]}
                <span className="text-[0.65rem] tracking-widest text-mist">{localeShort[l]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
