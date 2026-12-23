export const locales = ["en", "rw", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  rw: "Kinyarwanda",
  fr: "Français",
};

export const localeShort: Record<Locale, string> = { en: "EN", rw: "RW", fr: "FR" };

export const htmlLang: Record<Locale, string> = { en: "en", rw: "rw", fr: "fr" };
export const ogLocale: Record<Locale, string> = { en: "en_GB", rw: "rw_RW", fr: "fr_FR" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (locales as readonly string[]).includes(v);
}

export const LOCALE_COOKIE = "keza_lang";

/** Pick the localized column from a row with nameEn/nameRw/nameFr style fields. */
export function pick<T extends Record<string, unknown>>(row: T, field: string, locale: Locale): string {
  const suffix = locale === "en" ? "En" : locale === "rw" ? "Rw" : "Fr";
  const v = row[`${field}${suffix}`];
  if (typeof v === "string" && v.trim()) return v;
  const en = row[`${field}En`];
  return typeof en === "string" ? en : "";
}
