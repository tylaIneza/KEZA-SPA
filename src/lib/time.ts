// Kigali time helpers. Rwanda uses Central Africa Time (UTC+02:00) all year, no daylight saving,
// so conversions are exact with a fixed offset. Display formatting still uses the IANA zone.

export const KIGALI_TZ = "Africa/Kigali";
const OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" of the given instant in Kigali. */
export function kigaliDateString(d: Date = new Date()): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Hour 0–23 of the given instant in Kigali. */
export function kigaliHour(d: Date = new Date()): number {
  return new Date(d.getTime() + OFFSET_MS).getUTCHours();
}

/** Day of week 0 (Sunday) … 6 (Saturday) for a Kigali date string. */
export function dayOfWeek(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/** UTC instant for a Kigali date ("YYYY-MM-DD") + minutes after midnight. */
export function kigaliToUtc(dateStr: string, minutes = 0): Date {
  const base = Date.parse(`${dateStr}T00:00:00Z`);
  return new Date(base - OFFSET_MS + minutes * 60_000);
}

/** UTC start (inclusive) of a Kigali calendar day. */
export function startOfKigaliDay(dateStr: string): Date {
  return kigaliToUtc(dateStr, 0);
}

export function addDays(dateStr: string, n: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the Kigali week containing dateStr. */
export function startOfWeek(dateStr: string): string {
  const dow = dayOfWeek(dateStr); // 0 = Sunday
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(dateStr, diff);
}

export function startOfMonth(dateStr: string): string {
  return `${dateStr.slice(0, 7)}-01`;
}

export function endOfMonth(dateStr: string): string {
  const [y, m] = dateStr.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${dateStr.slice(0, 7)}-${String(last).padStart(2, "0")}`;
}

/** Inclusive list of date strings. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 1000; d = addDays(d, 1)) out.push(d);
  return out;
}

export function isValidDateString(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

/** "HH:MM" → minutes after midnight. "24:00" → 1440. */
export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToHm(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Minutes after Kigali midnight for a UTC instant. */
export function kigaliMinutes(d: Date): number {
  const k = new Date(d.getTime() + OFFSET_MS);
  return k.getUTCHours() * 60 + k.getUTCMinutes();
}

const localeMap: Record<string, string> = { en: "en-GB", fr: "fr-FR", rw: "rw-RW" };

export function formatKigaliDate(d: Date, locale = "en", opts?: Intl.DateTimeFormatOptions) {
  const loc = localeMap[locale] ?? "en-GB";
  const o: Intl.DateTimeFormatOptions = opts ?? { weekday: "short", day: "numeric", month: "short", year: "numeric" };
  try {
    return new Intl.DateTimeFormat(loc, { timeZone: KIGALI_TZ, ...o }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-GB", { timeZone: KIGALI_TZ, ...o }).format(d);
  }
}

export function formatKigaliTime(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: KIGALI_TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

/** Format a "YYYY-MM-DD" string for display without timezone drift. */
export function formatDateString(dateStr: string, locale = "en") {
  return formatKigaliDate(kigaliToUtc(dateStr, 12 * 60), locale);
}
