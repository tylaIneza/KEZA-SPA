import type { NextRequest } from "next/server";
import { SOURCE_LABELS } from "@/lib/analytics";
import { getAdmin, hasRole } from "@/lib/auth";
import { bookingWhere } from "@/lib/booking-filter";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { getAnalytics, getBookingReport, resolveRange } from "@/lib/reports";
import { formatKigaliTime, kigaliDateString } from "@/lib/time";

const LIMIT = 20_000;

export async function GET(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  const me = await getAdmin();
  if (!me) return new Response("Please sign in.", { status: 401 });
  if (!hasRole(me, "ADMIN")) return new Response("Not allowed.", { status: 403 });
  const { type } = await params;
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  let csv: string;
  let name = `${type}-${kigaliDateString()}`;

  if (type === "bookings") {
    const rows = await db.booking.findMany({ where: bookingWhere(sp), include: { customer: true }, orderBy: { startAt: "desc" }, take: LIMIT });
    csv = toCsv(
      ["Reference", "Status", "Date", "Time", "Minutes", "Service", "Location", "District", "Sector", "Address", "Customer", "Phone", "Email", "Service price", "Transport", "Total", "Paid", "Received"],
      rows.map((b) => [b.reference, b.status, kigaliDateString(b.startAt), formatKigaliTime(b.startAt), b.durationMinutes, b.serviceName, b.locationType, b.district, b.sector, b.address, b.customer.fullName, b.customer.phone, b.customer.email, b.servicePriceRwf, b.transportFeeRwf, b.totalPriceRwf, b.paidAmountRwf, kigaliDateString(b.createdAt)]),
    );
  } else if (type === "customers") {
    const rows = await db.customer.findMany({ include: { _count: { select: { bookings: true } } }, orderBy: { createdAt: "desc" }, take: LIMIT });
    csv = toCsv(["Name", "Phone", "Email", "Bookings", "Customer since"], rows.map((c) => [c.fullName, c.phone, c.email, c._count.bookings, kigaliDateString(c.createdAt)]));
  } else if (type === "analytics" || type === "report") {
    const r = resolveRange(sp, type === "report" ? "month" : "week");
    name = `${type}-${r.from}-to-${r.to}`;
    const a = await getAnalytics(r);
    const rows: (string | number)[][] = [];
    if (type === "report") {
      const b = await getBookingReport(r);
      rows.push(["Summary", "Bookings received", b.total], ["Summary", "Home and hotel bookings", b.home], ["Summary", "Payments recorded (RWF)", b.revenue]);
      for (const d of b.days) rows.push(["Bookings by day", d.key, d.value]);
      for (const s of b.services) rows.push(["Services", s.label, s.value]);
      for (const [k, v] of Object.entries(b.statuses)) rows.push(["Status", k, v]);
      for (const d of b.districts) rows.push(["Home service by district", d.label, d.value]);
    }
    rows.push(["Summary", "Unique visitors", a.visitors], ["Summary", "Page views", a.views], ["Summary", "Visitors who booked", a.bookers], ["Summary", "Booking conversion %", Number(a.conversion.toFixed(1))], ["Summary", "WhatsApp clicks", a.whatsapp]);
    const by = r.from === r.to ? "hour" : "day";
    for (const p of a.points) rows.push([`Unique visitors by ${by}`, p.key, p.visitors], [`Page views by ${by}`, p.key, p.views]);
    for (const [k, v] of Object.entries(a.sources)) rows.push(["Visitors by source", SOURCE_LABELS[k as keyof typeof SOURCE_LABELS] ?? k, v]);
    for (const [k, v] of Object.entries(a.devices)) rows.push(["Visitors by device", k, v]);
    for (const p of a.pages) rows.push(["Page views by page", p.path, p.views]);
    csv = toCsv(["Section", "Item", "Value"], rows);
  } else return new Response("Not found", { status: 404 });

  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="keza-spa-${name}.csv"`, "Cache-Control": "no-store" },
  });
}
