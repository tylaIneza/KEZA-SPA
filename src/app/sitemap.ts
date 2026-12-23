import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/seo";

const PAGES = ["", "/massage", "/waxing", "/menu", "/home-service", "/book", "/about", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) => {
    const languages = { ...Object.fromEntries(locales.map((l) => [l, `${siteUrl()}/${l}${p}`])), "x-default": `${siteUrl()}/en${p}` };
    return locales.map((l) => ({ url: `${siteUrl()}/${l}${p}`, alternates: { languages } }));
  });
}
