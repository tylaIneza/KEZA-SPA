import type { Metadata } from "next";
import { ColumnChart } from "@/components/admin/chart";
import { BarList, Card, PageTitle, RangeFilter, Stat } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatRwf } from "@/lib/format";
import { getAnalytics, getBookingReport, rangeQuery, resolveRange } from "@/lib/reports";
import { formatDateString, formatKigaliDate, startOfKigaliDay } from "@/lib/time";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  await requireAdmin("ADMIN");
  const range = resolveRange(await searchParams, "month");
  const [r, a] = await Promise.all([getBookingReport(range), getAnalytics(range)]);
  return (
    <>
      <PageTitle title="Reports" sub="Bookings are counted on the day the request was received."><a className="a-btn" href={`/admin/export/report?${rangeQuery(range)}`}>Download CSV</a></PageTitle>
      <RangeFilter base="/admin/reports" range={range} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Bookings received" value={r.total} /><Stat label="Home and hotel" value={r.home} /><Stat label="Unique visitors" value={a.visitors} />
        <Stat label="Booking conversion" value={`${a.conversion.toFixed(1)}%`} note={`${a.bookers} of ${a.visitors} visitors booked`} />
        <Stat label="Payments recorded" value={r.paidCount ? formatRwf(r.revenue) : "—"} note="For appointments in this period" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {range.from !== range.to && <div className="xl:col-span-2"><ColumnChart title="Bookings received by day" unit="bookings" data={r.days.map((d) => ({ label: formatKigaliDate(startOfKigaliDay(d.key), "en", { day: "numeric", month: "short" }), full: formatDateString(d.key), value: d.value }))} /></div>}
        <Card title="Popular services"><BarList items={r.services} /></Card>
        <div className="space-y-5">
          <Card title="Booking status"><BarList items={[["PENDING", "Pending"], ["CONFIRMED", "Confirmed"], ["COMPLETED", "Completed"], ["REJECTED", "Rejected"], ["CANCELLED", "Cancelled"]].map(([k, l]) => ({ label: l, value: r.statuses[k] ?? 0 }))} /></Card>
          <Card title="Home service by district"><BarList items={r.districts} empty="No home or hotel bookings in this period." /></Card>
        </div>
      </div>
    </>
  );
}
