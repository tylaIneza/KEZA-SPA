import type { Metadata } from "next";
import { locales, ogLocale, type Locale } from "@/i18n/config";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://kezaspa.com").replace(/\/$/, "");
}

/** Builds canonical URL, hreflang alternates and Open Graph data for a localized page. */
export function pageMetadata(lang: Locale, path: string, title: string, description: string, absoluteTitle = false): Metadata {
  const p = path === "/" ? "" : path;
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l === "rw" ? "rw" : l] = `${siteUrl()}/${l}${p}`;
  languages["x-default"] = `${siteUrl()}/en${p}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: `${siteUrl()}/${lang}${p}`, languages },
    openGraph: {
      type: "website",
      siteName: "KEZA SPA",
      title,
      description,
      url: `${siteUrl()}/${lang}${p}`,
      locale: ogLocale[lang],
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "KEZA SPA — Massage & Wellness, Kigali" }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.jpg"] },
  };
}
