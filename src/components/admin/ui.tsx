import Link from "next/link";
import type { ReactNode } from "react";
import type { Range } from "@/lib/reports";
import { formatDateString } from "@/lib/time";

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-white">{title}</h1>
        {sub && <p className="mt-1 text-sm text-mist">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, href, note }: { label: string; value: number | string; href?: string; note?: string }) {
  const body = (
    <>
      <p className="text-sm text-mist">{label}</p>
      <p className="mt-1 text-2xl font-medium text-white">{typeof value === "number" ? value.toLocaleString("en-US") : value}</p>
      {note && <p className="mt-1 text-xs text-mist">{note}</p>}
    </>
  );
  return href ? <Link href={href} className="a-card block transition hover:border-gold/60">{body}</Link> : <div className="a-card">{body}</div>;
}

export function Card({ title, sub, children, className = "" }: { title?: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`a-card ${className}`}>
      {title && <h2 className="text-lg font-medium text-white">{title}</h2>}
      {sub && <p className="mt-1 text-sm text-mist">{sub}</p>}
      <div className={title ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

const STATUS: Record<string, [string, string]> = {
  PENDING: ["● Pending", "border-amber-400/40 text-amber-200"],
  CONFIRMED: ["✓ Confirmed", "border-emerald-400/40 text-emerald-200"],
  COMPLETED: ["★ Completed", "border-sky-400/40 text-sky-200"],
  REJECTED: ["✕ Rejected", "border-red-400/40 text-red-200"],
  CANCELLED: ["– Cancelled", "border-neutral-500/60 text-neutral-300"],
};
export function StatusBadge({ status }: { status: string }) {
  const [label, cls] = STATUS[status] ?? [status, "border-line text-mist"];
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ${cls}`}>{label}</span>;
}

export const LOCATION_LABEL: Record<string, string> = { SPA: "At KEZA SPA", HOME: "Home service", HOTEL: "Hotel / private place" };

type FieldProps = {
  label: string; name: string; value?: string | number | null; type?: string; required?: boolean; help?: string;
  rows?: number; min?: number; max?: number; step?: string; maxLength?: number; autoComplete?: string; className?: string;
};
export function Field({ label, name, value, help, rows, className = "", type = "text", ...rest }: FieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {rows ? (
        <textarea name={name} defaultValue={value ?? ""} rows={rows} className="a-field" required={rest.required} maxLength={rest.maxLength} />
      ) : (
        <input name={name} type={type} defaultValue={value ?? ""} className="a-field" {...rest} />
      )}
      {help && <span className="mt-1 block text-xs text-mist">{help}</span>}
    </label>
  );
}

export function Check({ label, name, checked }: { label: string; name: string; checked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-200">
      <input type="checkbox" name={name} defaultChecked={checked} className="h-4 w-4 accent-gold" /> {label}
    </label>
  );
}

export function Select({ label, name, value, options, className = "" }: { label: string; name: string; value?: string | number; options: readonly (readonly [string | number, string])[]; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <select name={name} defaultValue={value} className="a-field">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-mist">{children}</p>;
}

/** Horizontal bars for a ranked breakdown; every value is labelled. */
export function BarList({ items, empty = "No data in this period yet." }: { items: { label: string; value: number }[]; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length || items.every((i) => i.value === 0)) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between gap-3 text-sm"><span className="truncate text-neutral-200" title={i.label}>{i.label}</span><span className="tabular-nums text-white">{i.value.toLocaleString("en-US")}</span></div>
          <div className="mt-1 h-2"><div className="h-2 rounded-r bg-gold" style={{ width: `${(i.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function RangeFilter({ base, range }: { base: string; range: Range }) {
  const tab = (p: string, l: string) => (
    <Link key={p} href={`${base}?period=${p}`} aria-current={range.period === p ? "true" : undefined} className={range.period === p ? "a-btn-gold" : "a-btn"}>{l}</Link>
  );
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-end gap-2">
        {tab("day", "Daily")}{tab("week", "Weekly")}{tab("month", "Monthly")}
        <form method="get" action={base} className="flex flex-wrap items-end gap-2 sm:ml-2">
          <input type="hidden" name="period" value="custom" />
          <input key={`f${range.from}`} type="date" name="from" aria-label="From date" defaultValue={range.from} required className="a-field !w-auto" />
          <input key={`t${range.to}`} type="date" name="to" aria-label="To date" defaultValue={range.to} required className="a-field !w-auto" />
          <button className={range.period === "custom" ? "a-btn-gold" : "a-btn"}>Custom range</button>
        </form>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-mist">
        {range.prev && <Link className="a-link" href={`${base}?period=${range.period}&date=${range.prev}`}>← Previous</Link>}
        <span className="text-white">{formatDateString(range.from)}{range.to !== range.from && ` – ${formatDateString(range.to)}`}</span>
        {range.next && <Link className="a-link" href={`${base}?period=${range.period}&date=${range.next}`}>Next →</Link>}
        <span>Kigali time</span>
      </p>
    </div>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between text-sm text-mist">
      {page > 1 ? <Link className="a-btn" href={href(page - 1)}>← Newer</Link> : <span />}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link className="a-btn" href={href(page + 1)}>Older →</Link> : <span />}
    </nav>
  );
}
