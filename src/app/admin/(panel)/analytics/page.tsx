import type { Metadata } from "next";
import { ColumnChart } from "@/components/admin/chart";
import { BarList, Card, Empty, PageTitle, RangeFilter, Stat } from "@/components/admin/ui";
import { SOURCE_LABELS, type Source } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";
import { getAnalytics, rangeQuery, resolveRange } from "@/lib/reports";
import { formatDateString, formatKigaliDate, startOfKigaliDay } from "@/lib/time";

export const metadata: Metadata = { title: "Visitors" };

export default async function Analytics({ searchParams }: PageProps<"/admin/analytics">) {
  await requireAdmin("ADMIN");
  const range = resolveRange(await searchParams);
  const a = await getAnalytics(range);
  const hourly = range.from === range.to;
  const label = (k: string) => (hourly ? { label: `${k.padStart(2, "0")}:00`, full: `${k.padStart(2, "0")}:00–${k.padStart(2, "0")}:59` } : { label: formatKigaliDate(startOfKigaliDay(k), "en", { day: "numeric", month: "short" }), full: formatDateString(k) });
  return (
    <>
      <PageTitle title="Visitors" sub="Each person's browser counts once per period. Known bots are excluded."><a className="a-btn" href={`/admin/export/analytics?${rangeQuery(range)}`}>Download CSV</a></PageTitle>
      <RangeFilter base="/admin/analytics" range={range} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Unique visitors" value={a.visitors} /><Stat label="Page views" value={a.views} /><Stat label="Bookings received" value={a.bookings} />
        <Stat label="Booking conversion" value={`${a.conversion.toFixed(1)}%`} note={`${a.bookers} of ${a.visitors} visitors booked`} /><Stat label="WhatsApp clicks" value={a.whatsapp} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <ColumnChart title={hourly ? "Unique visitors by hour" : "Unique visitors by day"} unit="visitors" data={a.points.map((p) => ({ ...label(p.key), value: p.visitors }))} />
        <ColumnChart title={hourly ? "Page views by hour" : "Page views by day"} unit="page views" data={a.points.map((p) => ({ ...label(p.key), value: p.views }))} />
        <Card title="Where visitors come from" sub="Unique visitors"><BarList items={(Object.keys(SOURCE_LABELS) as Source[]).map((k) => ({ label: SOURCE_LABELS[k], value: a.sources[k] ?? 0 })).sort((x, y) => y.value - x.value)} /></Card>
        <Card title="Devices" sub="Unique visitors"><BarList items={[["MOBILE", "Mobile"], ["DESKTOP", "Desktop"], ["TABLET", "Tablet"]].map(([k, l]) => ({ label: l, value: a.devices[k] ?? 0 }))} /></Card>
        <Card title="Most visited pages" className="xl:col-span-2">
          {a.pages.length ? <div className="overflow-x-auto"><table className="a-table"><thead><tr><th>Page</th><th className="text-right">Page views</th><th className="text-right">Unique visitors</th></tr></thead><tbody>{a.pages.map((p) => <tr key={p.path}><td className="break-all">{p.path}</td><td className="text-right tabular-nums">{p.views}</td><td className="text-right tabular-nums">{p.visitors}</td></tr>)}</tbody></table></div> : <Empty>No visits in this period yet.</Empty>}
        </Card>
      </div>
    </>
  );
}
