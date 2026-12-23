"use client";

import { useState } from "react";

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 4, 5, 10]) if (m * p >= v && (m * p) % 4 === 0) return m * p;
  return Math.ceil(v / 4) * 4;
}

/** Single-series column chart with hover/focus readout and a table view. */
export function ColumnChart({ title, unit, data }: { title: string; unit: string; data: { label: string; full: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const every = Math.ceil(data.length / 8);
  const h = hover == null ? null : data[hover];
  return (
    <figure className="a-card">
      <figcaption className="text-sm font-medium text-white">{title}</figcaption>
      <div className="relative mt-6 pl-10">
        <div className="relative h-48">
          {[4, 3, 2, 1, 0].map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${t * 25}%` }}>
              <span className="absolute -left-10 w-8 -translate-y-1/2 text-right text-xs tabular-nums text-mist">{((max * t) / 4).toLocaleString("en-US")}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex" onPointerLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div
                key={d.full} tabIndex={0} role="img" aria-label={`${d.full}: ${d.value} ${unit}`}
                className="flex h-full min-w-0 flex-1 items-end justify-center px-px outline-offset-0"
                onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              >
                <div className={`w-full max-w-6 rounded-t ${hover === i ? "bg-gold-light" : "bg-gold"}`} style={{ height: `${(d.value / max) * 100}%` }} />
              </div>
            ))}
          </div>
          {h && hover != null && (
            <div
              className="pointer-events-none absolute -top-3 z-10 whitespace-nowrap rounded-lg border border-line bg-ink px-3 py-1.5 text-xs shadow-lg"
              style={{ left: `${((hover + 0.5) / data.length) * 100}%`, transform: `translateX(-${((hover + 0.5) / data.length) * 100}%)` }}
            >
              <strong className="text-sm text-white">{h.value.toLocaleString("en-US")}</strong> <span className="text-mist">{unit} · {h.full}</span>
            </div>
          )}
        </div>
        <div className="mt-2 flex text-xs text-mist" aria-hidden>
          {data.map((d, i) => <span key={d.full} className="min-w-0 flex-1 text-center"><span className="inline-block w-0 whitespace-nowrap"><span className="inline-block -translate-x-1/2">{i % every === 0 ? d.label : ""}</span></span></span>)}
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-mist hover:text-white">View as table</summary>
        <div className="mt-2 max-h-60 overflow-auto">
          <table className="a-table"><tbody>{data.map((d) => <tr key={d.full}><td>{d.full}</td><td className="text-right tabular-nums">{d.value.toLocaleString("en-US")}</td></tr>)}</tbody></table>
        </div>
      </details>
    </figure>
  );
}
