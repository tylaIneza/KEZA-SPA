import Link from "next/link";
import type { Booking, Customer } from "@/generated/prisma/client";
import { formatRwf } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { formatKigaliDate, formatKigaliTime } from "@/lib/time";
import { Empty, LOCATION_LABEL, StatusBadge } from "./ui";

export function BookingTable({ rows, empty }: { rows: (Booking & { customer: Customer })[]; empty: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="a-table">
        <thead><tr><th>Reference</th><th>Appointment</th><th>Customer</th><th>Service</th><th>Where</th><th className="text-right">Total</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td><Link className="a-link whitespace-nowrap" href={`/admin/bookings/${b.id}`}>{b.reference}</Link></td>
              <td className="whitespace-nowrap">{formatKigaliDate(b.startAt)}<br /><span className="text-mist">{formatKigaliTime(b.startAt)} · {b.durationMinutes} min</span></td>
              <td>{b.customer.fullName}{b.customer.fullName && <br />}<span className="whitespace-nowrap text-mist">{formatPhone(b.customer.phone)}</span></td>
              <td>{b.serviceName}</td>
              <td>{LOCATION_LABEL[b.locationType]}{b.district && <><br /><span className="text-mist">{b.district}</span></>}</td>
              <td className="whitespace-nowrap text-right tabular-nums">{formatRwf(b.totalPriceRwf)}</td>
              <td><StatusBadge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
