"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type EventType = "PAGEVIEW" | "BOOKING_START" | "BOOKING_SUBMIT" | "WHATSAPP_CLICK";

function send(type: EventType, path: string, lang?: string, referrer?: string) {
  try {
    const params = new URLSearchParams(window.location.search);
    const body = JSON.stringify({
      type,
      path,
      lang,
      referrer: referrer ?? "",
      utm: params.get("utm_source") ?? "",
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    }
  } catch {
    /* analytics must never break the page */
  }
}

export function trackEvent(type: Exclude<EventType, "PAGEVIEW">) {
  send(type, window.location.pathname);
}

/** Records one page view per navigation. Visitor/session identity is handled by server cookies. */
export function Tracker({ lang }: { lang: string }) {
  const pathname = usePathname();
  const first = useRef(true);
  const sent = useRef<string | null>(null); // one beacon per navigation, even if the effect runs twice in development

  useEffect(() => {
    if (navigator.webdriver || sent.current === pathname) return;
    sent.current = pathname;
    // Only the first page of a visit carries the external referrer; later navigations are internal.
    const ref = first.current ? document.referrer : "";
    first.current = false;
    send("PAGEVIEW", pathname, lang, ref);
  }, [pathname, lang]);

  return null;
}
