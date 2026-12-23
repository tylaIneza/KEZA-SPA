import type { Metadata } from "next";
import Link from "next/link";
import { BookingTable } from "@/components/admin/booking-table";
import { Card, Field, PageTitle, Pager, Select } from "@/components/admin/ui";
import { hasRole, requireAdmin } from "@/lib/auth";
import { bookingWhere } from "@/lib/booking-filter";
import { db } from "@/lib/db";
import { one } from "@/lib/reports";

export const metadata: Metadata = { title: "Bookings" };
const SIZE = 25;

export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const where = bookingWhere(sp);
  const [total, services] = await Promise.all([
    db.booking.count({ where }),
    db.service.findMany({ select: { id: true, nameEn: true }, orderBy: { nameEn: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(one(sp.page)) || 1));
  const rows = await db.booking.findMany({ where, include: { customer: true }, orderBy: [{ startAt: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE });
  const q = new URLSearchParams(["q", "status", "service", "location", "from", "to"].flatMap((k) => (one(sp[k]) ? [[k, one(sp[k])]] : [])));
  const link = (p: number) => { const u = new URLSearchParams(q); u.set("page", String(p)); return `/admin/bookings?${u}`; };
  return (
    <>
      <PageTitle title="Bookings" sub={`${total.toLocaleString("en-US")} ${total === 1 ? "booking" : "bookings"} found`}>
        {hasRole(me, "ADMIN") && <a className="a-btn" href={`/admin/export/bookings?${q}`}>Download CSV</a>}
      </PageTitle>
      <form key={q.toString()} className="a-card mb-5 grid grid-cols-2 items-end gap-3 md:grid-cols-4 xl:grid-cols-7">
        <Field label="Search" name="q" value={one(sp.q)} help="Name, phone or reference" className="col-span-2 self-start" />
        <Select label="Status" name="status" value={one(sp.status)} className="self-start" options={[["", "All"], ["PENDING", "Pending"], ["CONFIRMED", "Confirmed"], ["COMPLETED", "Completed"], ["REJECTED", "Rejected"], ["CANCELLED", "Cancelled"]]} />
        <Select label="Service" name="service" value={one(sp.service)} className="self-start" options={[["", "All"], ...services.map((s) => [s.id, s.nameEn] as const)]} />
        <Select label="Location" name="location" value={one(sp.location)} className="self-start" options={[["", "All"], ["SPA", "At KEZA SPA"], ["MOBILE", "Home and hotel"], ["HOME", "Home"], ["HOTEL", "Hotel / private"]]} />
        <Field label="From" name="from" type="date" value={one(sp.from)} className="self-start" />
        <Field label="To" name="to" type="date" value={one(sp.to)} className="self-start" />
        <div className="col-span-2 flex gap-3"><button className="a-btn-gold">Apply filters</button>{q.size > 0 && <Link className="a-btn-plain" href="/admin/bookings">Clear</Link>}</div>
      </form>
      <Card><BookingTable rows={rows} empty="No bookings match these filters." /><Pager page={page} pages={pages} href={link} /></Card>
    </>
  );
}
