// Phone number normalisation for Rwanda (+250) with basic international support.
// Output is digits only in international form, e.g. "250781292120" — the format wa.me expects.

export function normalizePhone(input: string, defaultCountry = "250"): string | null {
  if (typeof input !== "string") return null;
  let s = input.trim();
  const hasPlus = s.startsWith("+");
  s = s.replace(/[^\d]/g, "");
  if (!s) return null;
  if (!hasPlus && s.startsWith("00")) s = s.slice(2);

  // Rwandan local formats: 07XXXXXXXX (10 digits) or 7XXXXXXXX (9 digits)
  if (!hasPlus && /^07\d{8}$/.test(s)) s = defaultCountry + s.slice(1);
  else if (!hasPlus && /^7\d{8}$/.test(s)) s = defaultCountry + s;

  if (s.startsWith("250")) {
    // Rwanda mobile numbers: 250 7[2389]X XXX XXX (12 digits)
    return /^2507[2389]\d{7}$/.test(s) ? s : null;
  }
  // Other countries: E.164 allows up to 15 digits
  return /^[1-9]\d{7,14}$/.test(s) ? s : null;
}

/** "250781292120" → "+250 781 292 120" */
export function formatPhone(intl: string): string {
  if (/^250\d{9}$/.test(intl)) return `+250 ${intl.slice(3, 6)} ${intl.slice(6, 9)} ${intl.slice(9)}`;
  return `+${intl}`;
}

/** "250781292120" → "0781292120" (local Rwandan display) */
export function localPhone(intl: string): string {
  if (/^250\d{9}$/.test(intl)) return `0${intl.slice(3)}`;
  return `+${intl}`;
}

/** Online customers book with a phone number only, so fall back to it when there is no name. */
export const customerName = (c: { fullName: string; phone: string }) => c.fullName || formatPhone(c.phone);
