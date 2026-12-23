"use server";

import { updateTag } from "next/cache";
import type { ActionState } from "@/components/admin/form";
import { requireAdmin } from "@/lib/auth";
import { baseDictionary, editableKeys, TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { bool, fail, httpsUrl, int, isEmail, ok, orNull, str } from "@/lib/form";
import { normalizePhone } from "@/lib/phone";
import { hmToMinutes, isValidDateString } from "@/lib/time";
import { deleteImage, saveImage } from "@/lib/uploads";
import { isLocale, locales } from "@/i18n/config";

export async function saveBusiness(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const businessName = str(f, "businessName", 120);
  if (!businessName) return fail("Enter the business name.");
  const whatsappNumber = normalizePhone(str(f, "whatsappNumber"));
  if (!whatsappNumber) return fail("The WhatsApp number is not valid. Example: 0781292120 or +250781292120.");
  const phoneNumber = normalizePhone(str(f, "phoneNumber"));
  if (!phoneNumber) return fail("The phone number is not valid. Example: 0781292120.");
  const email = orNull(f, "email", 191);
  if (email && !isEmail(email)) return fail("The email address is not valid.");
  const currency = str(f, "currency", 8).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return fail("Currency must be 3 letters, such as RWF or FRW.");
  const urls: Record<string, string | null> = {};
  for (const k of ["mapLink", "facebookUrl", "instagramUrl", "tiktokUrl", "xUrl"]) {
    const u = httpsUrl(f, k);
    if (u === undefined || (u && k !== "mapLink" && u.length > 255)) return fail(`The ${k === "mapLink" ? "Google Maps" : k.replace("Url", "")} link must be a full address starting with https://`);
    urls[k] = u;
  }
  const coord = (k: string, lim: number) => {
    const s = str(f, k);
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) && Math.abs(n) <= lim ? n : undefined;
  };
  const latitude = coord("latitude", 90);
  const longitude = coord("longitude", 180);
  if (latitude === undefined || longitude === undefined || (latitude === null) !== (longitude === null)) return fail("Enter both latitude and longitude, or leave both empty.");
  const required = ["taglineEn", "taglineRw", "taglineFr", "addressEn", "addressRw", "addressFr", "mapQuery"] as const;
  const texts = Object.fromEntries(required.map((k) => [k, str(f, k, k.startsWith("tagline") ? 200 : 255)])) as Record<(typeof required)[number], string>;
  if (required.some((k) => !texts[k])) return fail("Tagline, address and map search cannot be empty.");
  await db.siteSetting.update({
    where: { id: 1 },
    data: { businessName, businessCategory: str(f, "businessCategory", 120) || "Massage & Wellness", whatsappNumber, phoneNumber, email, currency, latitude, longitude, ...texts, ...urls },
  });
  updateTag(TAGS.settings);
  return ok("Saved. Every page and WhatsApp button now uses these details.");
}

export async function saveLogo(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const old = (await db.siteSetting.findUnique({ where: { id: 1 } }))?.logoUrl;
  let logoUrl: string | null = null;
  if (!bool(f, "reset")) {
    const up = await saveImage(f.get("logo"), 1000);
    if (!up.ok) return up;
    logoUrl = up.url;
  }
  await db.siteSetting.update({ where: { id: 1 }, data: { logoUrl } });
  await deleteImage(old);
  updateTag(TAGS.settings);
  return ok("Logo updated.");
}

export async function saveBookingRules(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const n = {
    slotIntervalMinutes: int(f, "slotIntervalMinutes", 5, 240),
    defaultDurationMinutes: int(f, "defaultDurationMinutes", 5, 600),
    spaCapacity: int(f, "spaCapacity", 1, 100),
    homeCapacity: int(f, "homeCapacity", 1, 100),
    minNoticeMinutes: int(f, "minNoticeMinutes", 0, 20160),
    maxDaysAhead: int(f, "maxDaysAhead", 1, 90),
  };
  if (Object.values(n).some((v) => v == null)) return fail("Please check the numbers: one is missing or out of range.");
  await db.siteSetting.update({ where: { id: 1 }, data: { ...(n as Record<keyof typeof n, number>), autoConfirm: bool(f, "autoConfirm") } });
  updateTag(TAGS.settings);
  return ok();
}

export async function saveHours(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const rows = [];
  for (let d = 0; d < 7; d++) {
    const openTime = str(f, `open${d}`);
    let closeTime = str(f, `close${d}`);
    if (closeTime === "00:00") closeTime = "24:00";
    const closed = bool(f, `closed${d}`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(openTime) || !/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(closeTime)) return fail("Enter valid opening and closing times.");
    if (!closed && hmToMinutes(closeTime) <= hmToMinutes(openTime)) return fail("Closing time must be after opening time (use 00:00 for midnight).");
    rows.push({ dayOfWeek: d, openTime, closeTime, closed });
  }
  await db.$transaction(rows.map((r) => db.openingHour.upsert({ where: { dayOfWeek: r.dayOfWeek }, update: r, create: r })));
  updateTag(TAGS.availability);
  return ok("Opening hours saved.");
}

export async function blockDate(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const date = str(f, "date");
  if (!isValidDateString(date)) return fail("Choose a date.");
  const reason = orNull(f, "reason", 200);
  await db.blockedDate.upsert({ where: { date }, update: { reason }, create: { date, reason } });
  updateTag(TAGS.availability);
  return ok("No new bookings will be accepted on this date.");
}

export async function unblockDate(id: number, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  await db.blockedDate.deleteMany({ where: { id } });
  updateTag(TAGS.availability);
  return ok("Reopened.");
}

export async function saveHomeService(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const fees = await db.transportFee.findMany();
  const updates = [];
  for (const t of fees) {
    const feeRwf = int(f, `fee${t.id}`);
    if (feeRwf == null) return fail(`Enter the transport charge for ${t.district} (0 if free).`);
    updates.push(db.transportFee.update({ where: { id: t.id }, data: { feeRwf } }));
  }
  await db.$transaction([
    ...updates,
    db.siteSetting.update({
      where: { id: 1 },
      data: {
        homeServiceEnabled: bool(f, "homeServiceEnabled"),
        homeServiceNoteEn: orNull(f, "homeServiceNoteEn"), homeServiceNoteRw: orNull(f, "homeServiceNoteRw"), homeServiceNoteFr: orNull(f, "homeServiceNoteFr"),
      },
    }),
  ]);
  updateTag(TAGS.settings);
  return ok("Home service settings saved.");
}

// ── Gallery ──

const photoFields = (f: FormData) => ({
  captionEn: orNull(f, "captionEn", 255), captionRw: orNull(f, "captionRw", 255), captionFr: orNull(f, "captionFr", 255), featured: bool(f, "featured"),
});

export async function addPhoto(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const up = await saveImage(f.get("photo"));
  if (!up.ok) return up;
  const last = await db.galleryImage.aggregate({ _max: { sortOrder: true } });
  await db.galleryImage.create({ data: { url: up.url, width: up.width, height: up.height, sortOrder: (last._max.sortOrder ?? 0) + 1, ...photoFields(f) } });
  updateTag(TAGS.gallery);
  return ok("Photo added.");
}

export async function savePhoto(id: number, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  await db.galleryImage.update({ where: { id }, data: photoFields(f) });
  updateTag(TAGS.gallery);
  return ok();
}

export async function movePhoto(id: number, dir: -1 | 1, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const all = await db.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true } });
  const i = all.findIndex((x) => x.id === id);
  const j = i + (dir === -1 ? -1 : 1);
  if (i < 0 || j < 0 || j >= all.length) return null;
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((x, n) => db.galleryImage.update({ where: { id: x.id }, data: { sortOrder: n + 1 } })));
  updateTag(TAGS.gallery);
  return null;
}

export async function deletePhoto(id: number, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const photo = await db.galleryImage.findUnique({ where: { id } });
  if (!photo) return fail("Photo not found.");
  await db.galleryImage.delete({ where: { id } });
  await deleteImage(photo.url);
  updateTag(TAGS.gallery);
  return ok("Photo deleted.");
}

// ── Testimonials ──

export async function saveTestimonial(id: number | null, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const language = str(f, "language");
  const data = { name: str(f, "name", 120), text: str(f, "text", 1500), rating: int(f, "rating", 1, 5) ?? 5, language: isLocale(language) ? language : "en", published: bool(f, "published") };
  if (!data.name || !data.text) return fail("Enter the client's name and their review.");
  if (id) await db.testimonial.update({ where: { id }, data });
  else await db.testimonial.create({ data });
  updateTag(TAGS.testimonials);
  return ok();
}

export async function deleteTestimonial(id: number, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  await db.testimonial.deleteMany({ where: { id } });
  updateTag(TAGS.testimonials);
  return ok("Deleted.");
}

// ── Website text ──

/** Saves one section of text. Text equal to the built-in wording (or left empty) removes the override. */
export async function saveContent(section: string, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const keys = editableKeys().filter((k) => k.key.startsWith(`${section}.`));
  const read = (o: unknown, path: string) => path.split(".").reduce<unknown>((c, p) => (c as Record<string, unknown> | undefined)?.[p], o);
  const ops = [];
  for (const locale of locales) {
    const base = baseDictionary(locale);
    for (const { key } of keys) {
      const raw = f.get(`${locale}:${key}`);
      if (raw === null) continue;
      const value = String(raw).replace(/\r\n/g, "\n").trim().slice(0, 5000);
      if (!value || value === read(base, key)) ops.push(db.contentBlock.deleteMany({ where: { key, locale } }));
      else ops.push(db.contentBlock.upsert({ where: { key_locale: { key, locale } }, update: { value }, create: { key, locale, value } }));
    }
  }
  if (!ops.length) return fail("Nothing to save.");
  await db.$transaction(ops);
  updateTag(TAGS.content);
  return ok("Text saved. The website is updated.");
}
