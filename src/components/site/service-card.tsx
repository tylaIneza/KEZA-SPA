import Image from "next/image";
import Link from "next/link";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import type { PublicService } from "@/lib/data";
import { formatRwf } from "@/lib/format";
import { ArrowRight, ClockIcon, HomeIcon, SpaIcon, SparkleIcon } from "@/components/icons";

export function ServiceCard({ s, lang, t, compact = false }: { s: PublicService; lang: Locale; t: Dictionary; compact?: boolean }) {
  const name = pick(s, "name", lang);
  const desc = pick(s, "description", lang);
  const Icon = s.category.slug === "waxing" ? SparkleIcon : SpaIcon;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-charcoal transition duration-500 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-[0_24px_60px_-30px_rgba(214,165,42,0.45)]">
      {!compact && (
        <div className="relative aspect-[16/10] overflow-hidden bg-ink">
          {s.imageUrl ? (
            <Image
              src={s.imageUrl}
              alt={name}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(214,165,42,0.22),transparent_62%)]">
              <Image src="/brand/emblem.png" alt="" width={160} height={84} className="h-auto w-28 opacity-80 transition duration-700 group-hover:scale-105" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-charcoal to-transparent" />
          {s.menuNumber && (
            <span className="absolute left-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-semibold text-ink">
              {s.menuNumber}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className={compact ? "flex flex-col gap-3" : "flex items-start justify-between gap-4"}>
          <h3 className="font-display text-2xl font-semibold leading-tight text-white">
            {compact && <Icon size={18} className="mr-2 inline -translate-y-0.5 text-gold" />}
            {name}
          </h3>
          <p className="shrink-0 self-start rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-sm font-medium text-gold-light">
            {formatRwf(s.priceRwf, t.common.currency)}
          </p>
        </div>
        <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-mist">{desc}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-400">
          {s.durationMinutes ? (
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon size={14} className="text-gold" /> {s.durationMinutes} {t.common.minutes}
            </span>
          ) : null}
          {s.homeServiceAvailable && (
            <span className="inline-flex items-center gap-1.5">
              <HomeIcon size={14} className="text-gold" /> {t.common.homeServiceAvailable}
            </span>
          )}
        </div>
        <Link
          href={`/${lang}/book?service=${s.slug}`}
          className="mt-6 inline-flex items-center gap-2 self-start text-sm font-medium text-gold-light transition group-hover:gap-3"
          aria-label={`${t.common.bookNow}: ${name}`}
        >
          {t.common.bookNow} <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

/** Compact price-list row, used in the online menu. */
export function ServiceRow({ s, lang, t }: { s: PublicService; lang: Locale; t: Dictionary }) {
  const name = pick(s, "name", lang);
  return (
    <Link
      href={`/${lang}/book?service=${s.slug}`}
      className="group flex items-center gap-4 border-b border-line/70 py-4 transition hover:border-gold/50"
    >
      {s.menuNumber ? (
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-semibold text-ink">{s.menuNumber}</span>
      ) : (
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold"><SparkleIcon size={13} /></span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.05rem] text-white group-hover:text-gold-light">{name}</span>
        {s.durationMinutes ? <span className="text-xs text-neutral-500">{s.durationMinutes} {t.common.minutes}</span> : null}
      </span>
      <span className="hidden flex-1 border-b border-dotted border-gold/30 sm:block" aria-hidden />
      <span className="shrink-0 font-medium text-gold-light">{formatRwf(s.priceRwf, t.common.currency)}</span>
      <ArrowRight size={16} className="shrink-0 text-neutral-600 transition group-hover:translate-x-0.5 group-hover:text-gold" />
    </Link>
  );
}
