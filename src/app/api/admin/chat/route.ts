import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

/** Conversation list and unread total, polled by the admin. */
export async function GET() {
  if (!(await getAdmin())) return Response.json({}, { status: 401 });
  const rows = await db.chatConversation.findMany({
    orderBy: { lastMessageAt: "desc" }, take: 100,
    include: { messages: { orderBy: { id: "desc" }, take: 1, select: { body: true, fromAdmin: true } } },
  });
  const sum = await db.chatConversation.aggregate({ _sum: { adminUnread: true } });
  return Response.json(
    {
      unread: sum._sum.adminUnread ?? 0,
      chats: rows.map((c) => ({ id: c.id, phone: c.phone, language: c.language, unread: c.adminUnread, at: c.lastMessageAt, last: c.messages[0]?.body.slice(0, 80) ?? "", lastFromAdmin: !!c.messages[0]?.fromAdmin })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
