import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { saveCustomerNotes } from "@/app/actions/admin/bookings";
import { BookingTable } from "@/components/admin/booking-table";
import { ActionForm } from "@/components/admin/form";
import { Card, Field, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { customerName, formatPhone } from "@/lib/phone";
import { formatKigaliDate } from "@/lib/time";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const c = await db.customer.findUnique({ where: { id }, include: { bookings: { orderBy: { startAt: "desc" }, take: 200, include: { customer: true } } } });
  if (!c) notFound();
  return (
    <>
      <PageTitle title={customerName(c)} sub={`Customer since ${formatKigaliDate(c.createdAt)}`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Contact">
          <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a className="a-link" href={`tel:+${c.phone}`}>{formatPhone(c.phone)}</a>
            <a className="a-link" target="_blank" rel="noopener noreferrer" href={whatsappLink(c.phone)}>WhatsApp</a>
            {c.email && <a className="a-link break-all" href={`mailto:${c.email}`}>{c.email}</a>}
          </p>
        </Card>
        <Card title="Private notes"><ActionForm action={saveCustomerNotes.bind(null, c.id)}><Field label="Only your team sees this" name="notes" rows={3} value={c.notes} /></ActionForm></Card>
      </div>
      <Card title="Booking history" className="mt-5"><BookingTable rows={c.bookings} empty="No bookings." /></Card>
    </>
  );
}
