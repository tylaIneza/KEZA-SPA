import type { Metadata } from "next";
import Link from "next/link";
import { setMessageStatus } from "@/app/actions/admin/bookings";
import { ActionForm } from "@/components/admin/form";
import { Card, Empty, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/phone";
import { one } from "@/lib/reports";
import { formatKigaliDate, formatKigaliTime } from "@/lib/time";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Messages" };

export default async function Messages({ searchParams }: PageProps<"/admin/messages">) {
  await requireAdmin();
  const archived = one((await searchParams).view) === "archived";
  const rows = await db.contactMessage.findMany({ where: { status: archived ? "ARCHIVED" : { in: ["NEW", "READ"] } }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageTitle title="Messages" sub="From the website contact form (latest 100)"><Link className="a-btn" href={archived ? "/admin/messages" : "/admin/messages?view=archived"}>{archived ? "Show inbox" : "Show archived"}</Link></PageTitle>
      <div className="space-y-4">
        {!rows.length && <Card><Empty>{archived ? "Nothing archived." : "No messages yet."}</Empty></Card>}
        {rows.map((m) => (
          <Card key={m.id}>
            <p className="flex flex-wrap items-baseline justify-between gap-2"><strong className="font-medium">{m.name}{m.status === "NEW" && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs text-ink">New</span>}</strong><span className="text-xs text-mist">{formatKigaliDate(m.createdAt)}, {formatKigaliTime(m.createdAt)}</span></p>
            <p className="mt-1 flex flex-wrap gap-4 text-sm">
              {m.phone && <><a className="a-link" href={`tel:+${m.phone}`}>{formatPhone(m.phone)}</a><a className="a-link" target="_blank" rel="noopener noreferrer" href={whatsappLink(m.phone)}>WhatsApp</a></>}
              {m.email && <a className="a-link break-all" href={`mailto:${m.email}`}>{m.email}</a>}
            </p>
            <p className="my-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-200">{m.message}</p>
            <div className="flex flex-wrap gap-3">
              {m.status === "NEW" && <ActionForm compact variant="outline" submit="Mark as read" action={setMessageStatus.bind(null, m.id, "READ")} />}
              <ActionForm compact variant="plain" submit={archived ? "Move to inbox" : "Archive"} action={setMessageStatus.bind(null, m.id, archived ? "READ" : "ARCHIVED")} />
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
