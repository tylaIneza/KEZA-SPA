export const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? "").trim().slice(0, max);
export const orNull = (f: FormData, k: string, max = 5000) => str(f, k, max) || null;
export const bool = (f: FormData, k: string) => f.get(k) === "on";
/** Whole number within [min, max], or null if missing/invalid. Accepts "25,000". */
export function int(f: FormData, k: string, min = 0, max = 100_000_000): number | null {
  const s = str(f, k).replace(/[,\s]/g, "");
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= min && n <= max ? n : null;
}
export function httpsUrl(f: FormData, k: string): string | null | undefined {
  const s = str(f, k, 500);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 191;
export const ok = (message = "Saved.") => ({ ok: true, message });
export const fail = (message: string) => ({ ok: false, message });
