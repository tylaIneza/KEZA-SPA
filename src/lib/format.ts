/** 25000 → "25,000 RWF" */
export function formatRwf(amount: number, currency = "RWF"): string {
  return `${new Intl.NumberFormat("en-US").format(Math.round(amount))} ${currency}`;
}

export function interpolate(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** "24:00" → "12:00 AM", "09:00" → "9:00 AM" */
export function to12h(hm: string): string {
  let [h] = hm.split(":").map(Number);
  const m = hm.split(":")[1] ?? "00";
  h = h % 24;
  const suffix = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

/** True when every day runs from midnight to midnight. */
export const isOpen24h = (hours: { openTime: string; closeTime: string; closed: boolean }[]) =>
  hours.every((h) => !h.closed && h.openTime === "00:00" && h.closeTime === "24:00");

export function displayTime(hm: string, locale: string): string {
  if (locale === "en") return to12h(hm);
  return hm === "24:00" ? "00:00" : hm; // 24-hour clock for French and Kinyarwanda
}
