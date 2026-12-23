import Link from "next/link";
import { BookingTable } from "@/components/admin/booking-table";
import { Card, PageTitle, Stat } from "@/components/admin/ui";
import { hasRole, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatRwf } from "@/lib/format";
import { utcRange, visitorTotals } from "@/lib/reports";
import { endOfMonth, formatDateString, kigaliDateString, startOfMonth, startOfWeek, addDays } from "@/lib/time";

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const me = await requireAdmin();
  const denied = (await searchParams).denied;
  const today = kigaliDateString();
  const week = startOfWeek(today);
  const month = { from: startOfMonth(today), to: endOfMonth(today) };
  const [byStatus, todayCount, customers, all, d, w, m, revenue, next, pending] = await Promise.all([
    db.booking.groupBy({ by: ["status"], _count: true }),
    db.booking.count({ where: { startAt: utcRange({ from: today, to: today }), status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] } } }),
    db.customer.count(),
    visitorTotals(),
    visitorTotals(today, today),
    visitorTotals(week, addDays(week, 6)),
    visitorTotals(month.from, month.to),
    db.booking.aggregate({ where: { startAt: utcRange(month), paidAmountRwf: { not: null } }, _sum: { paidAmountRwf: true }, _count: true }),
    db.booking.findMany({ where: { status: "CONFIRMED", endAt: { gte: new Date() } }, orderBy: { startAt: "asc" }, take: 6, include: { customer: true } }),
    db.booking.findMany({ where: { status: "PENDING" }, orderBy: { startAt: "asc" }, take: 6, include: { customer: true } }),
  ]);
  const n = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const total = byStatus.reduce((a, b) => a + b._count, 0);
  const manager = hasRole(me, "ADMIN");
  return (
    <>
      <PageTitle title="Dashboard" sub={`${formatDateString(today)} · Kigali time`} />
      {denied && <p role="alert" className="mb-5 text-sm text-red-300">Your account does not have access to that page.</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Today's appointments" value={todayCount} href={`/admin/bookings?from=${today}&to=${today}`} />
        <Stat label="Pending" value={n("PENDING")} href="/admin/bookings?status=PENDING" note={n("PENDING") ? "Waiting for your answer" : undefined} />
        <Stat label="Confirmed" value={n("CONFIRMED")} href="/admin/bookings?status=CONFIRMED" />
        <Stat label="Completed" value={n("COMPLETED")} href="/admin/bookings?status=COMPLETED" />
        <Stat label="Cancelled" value={n("CANCELLED")} href="/admin/bookings?status=CANCELLED" />
        <Stat label="Total bookings" value={total} href="/admin/bookings" />
        <Stat label="Customers" value={customers} href="/admin/customers" />
        {manager && <Stat label="Revenue this month" value={revenue._count ? formatRwf(revenue._sum.paidAmountRwf ?? 0) : "—"} note={revenue._count ? `${revenue._count} recorded ${revenue._count === 1 ? "payment" : "payments"}` : "No payments recorded yet"} />}
      </div>
      {manager && (
        <>
          <div className="mb-3 mt-8 flex items-baseline justify-between"><h2 className="text-lg font-medium">Website visitors</h2><Link className="a-link text-sm" href="/admin/analytics">Full analytics</Link></div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Visitors today" value={d.visitors} note={`${d.views} page views`} href="/admin/analytics?period=day" />
            <Stat label="Visitors this week" value={w.visitors} note={`${w.views} page views`} href="/admin/analytics?period=week" />
            <Stat label="Visitors this month" value={m.visitors} note={`${m.views} page views`} href="/admin/analytics?period=month" />
            <Stat label="All visitors" value={all.visitors} note={`${all.views} page views`} />
          </div>
        </>
      )}
      <div className="mt-8 space-y-5">
        <Card title="Requests to answer"><BookingTable rows={pending} empty="No pending requests." /></Card>
        <Card title="Next confirmed appointments"><BookingTable rows={next} empty="No upcoming confirmed appointments." /></Card>
      </div>
    </>
  );
}
