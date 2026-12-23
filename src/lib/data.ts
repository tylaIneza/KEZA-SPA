import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import en, { type Dictionary } from "@/i18n/en";
import fr from "@/i18n/fr";
import rw from "@/i18n/rw";
import type { Locale } from "@/i18n/config";

// Cache tags. Admin actions call updateTag(...) with these so the public site updates instantly.
export const TAGS = {
  settings: "settings",
  services: "services",
  gallery: "gallery",
  testimonials: "testimonials",
  content: "content",
  availability: "availability",
} as const;

export type Settings = Awaited<ReturnType<typeof getSettings>>;

export async function getSettings() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);
  const s = await db.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  return {
    ...s,
    latitude: s.latitude ? Number(s.latitude) : null,
    longitude: s.longitude ? Number(s.longitude) : null,
  };
}

export async function getOpeningHours() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.availability);
  const rows = await db.openingHour.findMany({ orderBy: { dayOfWeek: "asc" } });
  const byDay = new Map(rows.map((r) => [r.dayOfWeek, r]));
  return Array.from({ length: 7 }, (_, d) => byDay.get(d) ?? { dayOfWeek: d, openTime: "09:00", closeTime: "24:00", closed: false });
}

export async function getTransportFees() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);
  return db.transportFee.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { district: "asc" }] });
}

export type PublicService = Awaited<ReturnType<typeof getServices>>[number];

export async function getServices() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.services);
  return db.service.findMany({
    where: { active: true, category: { active: true } },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { id: "asc" }],
    include: { category: { select: { slug: true, nameEn: true, nameRw: true, nameFr: true } } },
  });
}

export async function getCategories() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.services);
  return db.serviceCategory.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
}

export async function getGallery() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.gallery);
  return db.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
}

export async function getTestimonials() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.testimonials);
  return db.testimonial.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { id: "desc" }] });
}

const base: Record<Locale, Dictionary> = { en, rw, fr };

/** Dictionary for a locale, with admin overrides (ContentBlock) applied to string entries. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.content);
  const dict = structuredClone(base[locale] ?? en);
  const overrides = await db.contentBlock.findMany({ where: { locale } });
  for (const o of overrides) setPath(dict as unknown as Record<string, unknown>, o.key, o.value);
  dict.common.currency = (await getSettings()).currency; // one currency label everywhere, set in Settings
  return dict;
}

function setPath(obj: Record<string, unknown>, path: string, value: string) {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur === null || typeof cur !== "object") return;
    cur = (cur as Record<string, unknown>)[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (cur && typeof cur === "object" && typeof (cur as Record<string, unknown>)[last] === "string" && value.trim()) {
    (cur as Record<string, unknown>)[last] = value;
  }
}

/** Every editable string key of the dictionary, flattened ("home.introBody", "home.why.0.title" …). */
export function editableKeys(): { key: string; en: string }[] {
  const out: { key: string; en: string }[] = [];
  const walk = (o: unknown, prefix: string) => {
    if (typeof o === "string") out.push({ key: prefix, en: o });
    else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, prefix ? `${prefix}.${k}` : k);
  };
  walk(en, "");
  return out;
}

export function baseDictionary(locale: Locale): Dictionary {
  return base[locale] ?? en;
}
