import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { rescheduleBooking, saveBookingDetails, setBookingStatus } from "@/app/actions/admin/bookings";
import { ActionForm } from "@/components/admin/form";
import { Card, Field, LOCATION_LABEL, PageTitle, StatusBadge } from "@/components/admin/ui";
import type { BookingStatus } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { bookingLocalParts, STATUS_TRANSITIONS } from "@/lib/booking";
import { db } from "@/lib/db";
import { formatRwf } from "@/lib/format";
import { customerName, formatPhone } from "@/lib/phone";
import { formatKigaliDate, formatKigaliTime } from "@/lib/time";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Booking" };

const ACTIONS: Record<BookingStatus, { label: string; variant: "gold" | "outline" | "danger"; confirm?: string }> = {
  CONFIRMED: { label: "Approve", variant: "gold" },
  REJECTED: { label: "Reject", variant: "danger", confirm: "Reject this request?" },
  CANCELLED: { label: "Cancel booking", variant: "danger", confirm: "Cancel this booking?" },
  COMPLETED: { label: "Mark completed", variant: "gold" },
  PENDING: { label: "Move back to pending", variant: "outline" },
};

function customerMessage(lang: string, status: BookingStatus, ref: string, date: string, time: string) {
  const en: Record<BookingStatus, string> = {
    PENDING: `Hello from KEZA SPA. We received your booking ${ref} for ${date} at ${time} and will confirm shortly.`,
    CONFIRMED: `Hello from KEZA SPA. Your booking ${ref} is confirmed for ${date} at ${time}. See you soon!`,
    REJECTED: `Hello from KEZA SPA. Unfortunately we cannot take booking ${ref} on ${date} at ${time}. Would another time suit you?`,
    CANCELLED: `Hello from KEZA SPA. Your booking ${ref} for ${date} at ${time} has been cancelled.`,
    COMPLETED: `Hello from KEZA SPA. Thank you for your visit!`,
  };
  const fr: Record<BookingStatus, string> = {
    PENDING: `Bonjour, ici KEZA SPA. Nous avons bien reçu votre réservation ${ref} pour le ${date} à ${time} et nous la confirmerons bientôt.`,
    CONFIRMED: `Bonjour, ici KEZA SPA. Votre réservation ${ref} est confirmée pour le ${date} à ${time}. À bientôt !`,
    REJECTED: `Bonjour, ici KEZA SPA. Nous ne pouvons malheureusement pas accepter la réservation ${ref} le ${date} à ${time}. Un autre horaire vous conviendrait-il ?`,
    CANCELLED: `Bonjour, ici KEZA SPA. Votre réservation ${ref} du ${date} à ${time} a été annulée.`,
    COMPLETED: `Bonjour, ici KEZA SPA. Merci de votre visite !`,
  };
  const rw: Record<BookingStatus, string> = {
    PENDING: `Muraho, ni KEZA SPA. Twakiriye ubusabe bwawe ${ref} bwo ku wa ${date} saa ${time}, turabwemeza vuba.`,
    CONFIRMED: `Muraho, ni KEZA SPA. Gahunda yawe ${ref} yemejwe ku wa ${date} saa ${time}. Murakaza neza!`,
    REJECTED: `Muraho, ni KEZA SPA. Mutwihanganire, ntidushoboye kwakira gahunda ${ref} yo ku wa ${date} saa ${time}. Hari ikindi gihe cyababera cyiza?`,
    CANCELLED: `Muraho, ni KEZA SPA. Gahunda yawe ${ref} yo ku wa ${date} saa ${time} yahagaritswe.`,
    COMPLETED: `Muraho, ni KEZA SPA. Murakoze kudusura!`,
  };
  return (lang === "fr" ? fr : lang === "rw" ? rw : en)[status];
}

export default async function BookingPage({ params }: PageProps<"/admin/bookings/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const b = await db.booking.findUnique({
    where: { id },
    include: { customer: true, events: { orderBy: { id: "desc" }, include: { admin: { select: { name: true } } } } },
  });
  if (!b) notFound();
  const mobile = b.locationType !== "SPA";
  const local = bookingLocalParts(b.startAt);
  const map = b.latitude && b.longitude ? `${b.latitude},${b.longitude}` : [b.placeName, b.address, b.sector, b.district, "Kigali"].filter(Boolean).join(", ");
  const rows: [string, React.ReactNode][] = [
    ["Service", b.serviceName],
    ["Appointment", `${formatKigaliDate(b.startAt)}, ${formatKigaliTime(b.startAt)}–${formatKigaliTime(b.endAt)}`],
    ["Where", LOCATION_LABEL[b.locationType]],
    ...(mobile
      ? ([
          ["District / sector", [b.district, b.sector].filter(Boolean).join(" / ") || "—"],
          ...(b.placeName ? [["Building", b.placeName] as [string, string]] : []),
          ["Address", b.address ?? "—"],
          ["Map", <a key="m" className="a-link" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map)}`}>{b.latitude ? "Open customer's pin" : "Search address"}</a>],
        ] as [string, React.ReactNode][])
      : []),
    ["Instructions", b.customerNotes || "—"],
    ["Service price", formatRwf(b.servicePriceRwf)],
    ...(mobile ? ([["Transport", formatRwf(b.transportFeeRwf)]] as [string, string][]) : []),
    ["Total", <strong key="t" className="font-medium text-gold-light">{formatRwf(b.totalPriceRwf)}</strong>],
    ["Paid", b.paidAmountRwf == null ? "Not recorded" : formatRwf(b.paidAmountRwf)],
  ];
  const canMove = b.status === "PENDING" || b.status === "CONFIRMED";
  return (
    <>
      <PageTitle title={b.reference} sub={`Received ${formatKigaliDate(b.createdAt)}, ${formatKigaliTime(b.createdAt)}`}>
        <StatusBadge status={b.status} />
      </PageTitle>
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5">
          <Card title="Decision">
            <div className="flex flex-wrap gap-3">
              {STATUS_TRANSITIONS[b.status].map((to) => (
                <ActionForm key={`${b.status}${to}`} action={setBookingStatus.bind(null, b.id, to)} submit={b.status === "COMPLETED" ? "Undo completed" : ACTIONS[to].label} variant={ACTIONS[to].variant} confirm={ACTIONS[to].confirm} compact />
              ))}
            </div>
            <a className="a-link mt-5 inline-block text-sm" target="_blank" rel="noopener noreferrer"
              href={whatsappLink(b.customer.phone, customerMessage(b.language, b.status, b.reference, formatKigaliDate(b.startAt, b.language), formatKigaliTime(b.startAt)))}>
              Tell the customer on WhatsApp
            </a>
          </Card>
          <Card title="Details">
            <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-3 text-sm">
              {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-mist">{k}</dt><dd className="min-w-0 whitespace-pre-wrap break-words">{v}</dd></div>)}
            </dl>
          </Card>
        </div>
        <div className="space-y-5">
          <Card title="Customer">
            <p><Link className="a-link" href={`/admin/customers/${b.customerId}`}>{customerName(b.customer)}</Link></p>
            <p className="mt-1 text-sm"><a className="a-link" href={`tel:+${b.customer.phone}`}>{formatPhone(b.customer.phone)}</a></p>
            {b.customer.email && <p className="mt-1 break-all text-sm"><a className="a-link" href={`mailto:${b.customer.email}`}>{b.customer.email}</a></p>}
          </Card>
          {canMove && (
            <Card title="Reschedule">
              <ActionForm resetKey={b.startAt.toISOString()} action={rescheduleBooking.bind(null, b.id)} submit="Reschedule" variant="outline">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Date" name="date" type="date" value={local.date} required />
                  <Field label="Time (Kigali)" name="time" type="time" value={local.time} required />
                  <Field label="Duration (minutes)" name="duration" type="number" min={5} max={600} value={b.durationMinutes} required />
                </div>
              </ActionForm>
            </Card>
          )}
          <Card title="Payment and notes">
            <ActionForm resetKey={`${b.paidAmountRwf}-${b.transportFeeRwf}`} action={saveBookingDetails.bind(null, b.id)}>
              <div className="space-y-3">
                {mobile ? <Field label="Transport charge (RWF)" name="transportFeeRwf" type="number" min={0} value={b.transportFeeRwf} required /> : <input type="hidden" name="transportFeeRwf" value={0} />}
                <Field label="Amount paid (RWF)" name="paidAmountRwf" type="number" min={0} value={b.paidAmountRwf} help="Leave empty until the money is received." />
                <Field label="Private notes" name="adminNotes" rows={3} value={b.adminNotes} help="Only your team sees this." />
              </div>
            </ActionForm>
          </Card>
          <Card title="History">
            <ul className="space-y-3 text-sm">
              {b.events.map((e) => (
                <li key={e.id}>
                  <p>{e.fromStatus && e.toStatus ? `${e.fromStatus.toLowerCase()} → ${e.toStatus.toLowerCase()}` : ""}{e.note && <span className="block">{e.note}</span>}</p>
                  <p className="text-xs text-mist">{formatKigaliDate(e.createdAt)}, {formatKigaliTime(e.createdAt)}{e.admin && ` · ${e.admin.name}`}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
