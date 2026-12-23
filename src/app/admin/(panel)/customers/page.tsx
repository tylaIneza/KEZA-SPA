import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Field, PageTitle, Pager } from "@/components/admin/ui";
import { hasRole, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { customerName, formatPhone } from "@/lib/phone";
import { one } from "@/lib/reports";
import { formatKigaliDate } from "@/lib/time";

export const metadata: Metadata = { title: "Customers" };
const SIZE = 30;

export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100);
  const digits = q.replace(/\D/g, "").replace(/^0+/, "");
  const where = q ? { OR: [{ fullName: { contains: q } }, { email: { contains: q } }, ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : [])] } : {};
  const total = await db.customer.count({ where });
  const pages = Math.max(1, Math.ceil(total / SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(one(sp.page)) || 1));
  const rows = await db.customer.findMany({
    where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE,
    include: { _count: { select: { bookings: true } }, bookings: { orderBy: { startAt: "desc" }, take: 1, select: { startAt: true } } },
  });
  return (
    <>
      <PageTitle title="Customers" sub={`${total.toLocaleString("en-US")} found`}>
        {hasRole(me, "ADMIN") && <a className="a-btn" href={"/admin/export/customers"} download>Download CSV</a>}
      </PageTitle>
      <form key={q} className="mb-5 flex max-w-lg items-end gap-3"><Field label="Search name, phone or email" name="q" value={q} className="flex-1" /><button className="a-btn-gold">Search</button></form>
      <Card>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th className="text-right">Bookings</th><th>Latest appointment</th></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={c.id}>
                  <td><Link className="a-link" href={`/admin/customers/${c.id}`}>{customerName(c)}</Link></td><td className="whitespace-nowrap">{formatPhone(c.phone)}</td><td>{c.email ?? "—"}</td>
                  <td className="text-right tabular-nums">{c._count.bookings}</td><td className="whitespace-nowrap">{c.bookings[0] ? formatKigaliDate(c.bookings[0].startAt) : "—"}</td>
                </tr>))}</tbody>
            </table>
          </div>
        ) : <Empty>{q ? "No customer matches your search." : "Customers appear here after their first booking."}</Empty>}
        <Pager page={page} pages={pages} href={(p) => `/admin/customers?${new URLSearchParams({ q, page: String(p) })}`} />
      </Card>
    </>
  );
}
