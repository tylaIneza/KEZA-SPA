"use client";

import { genericMessages, whatsappLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/icons";
import { trackEvent } from "./tracker";

export function FloatingWhatsApp({ number, lang, label }: { number: string; lang: string; label: string }) {
  return (
    <a
      href={whatsappLink(number, genericMessages[lang] ?? genericMessages.en)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent("WHATSAPP_CLICK")}
      aria-label={label}
      className="group fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,0.55)] ring-1 ring-white/20 transition hover:scale-105 sm:bottom-7 sm:right-7"
    >
      <WhatsAppIcon size={28} />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-charcoal px-3 py-1.5 text-xs text-white opacity-0 ring-1 ring-line transition group-hover:opacity-100 sm:block">
        {label}
      </span>
    </a>
  );
}
