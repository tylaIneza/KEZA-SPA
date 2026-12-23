import { getOpeningHours } from "@/lib/data";
import { displayTime, isOpen24h } from "@/lib/format";
import type { Dictionary } from "@/i18n/en";

/** Opening hours, collapsed to one line when every day is the same. */
export async function OpeningHours({ lang, t, className = "" }: { lang: string; t: Dictionary; className?: string }) {
  const hours = await getOpeningHours();
  if (isOpen24h(hours)) return <p className={`text-white ${className}`}>{t.common.open24}</p>;
  const fmt = (h: (typeof hours)[number]) =>
    h.closed ? t.common.closed : `${displayTime(h.openTime, lang)} – ${displayTime(h.closeTime, lang)}`;
  const lines = hours.map(fmt);
  if (lines.every((l) => l === lines[0])) {
    return (
      <div className={className}>
        <p className="text-white">{t.common.openDaily}</p>
        <p className="text-mist">{lines[0]}</p>
      </div>
    );
  }
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm ${className}`}>
      {order.map((d) => (
        <div key={d} className="contents">
          <dt className="text-mist">{t.days[d]}</dt>
          <dd className="text-white">{lines[d]}</dd>
        </div>
      ))}
    </dl>
  );
}
