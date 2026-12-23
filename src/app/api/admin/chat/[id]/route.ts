import { getAdmin } from "@/lib/auth";
import { afterParam, CHAT_MAX, chatMessages, readJson, sameOrigin } from "@/lib/chat";
import { db } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };
const denied = () => Response.json({}, { status: 401 });

export async function GET(req: Request, { params }: Ctx) {
  if (!(await getAdmin())) return denied();
  const { id } = await params;
  const messages = await chatMessages(id, afterParam(req), "admin");
  if (messages.some((m) => !m.mine)) await db.chatConversation.updateMany({ where: { id }, data: { adminUnread: 0 } });
  return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request, { params }: Ctx) {
  const me = await getAdmin();
  if (!me) return denied();
  if (!sameOrigin(req)) return Response.json({}, { status: 403 });
  const { id } = await params;
  const data = await readJson(req);
  const body = typeof data?.text === "string" ? data.text.trim() : "";
  if (!body || body.length > CHAT_MAX) return Response.json({}, { status: 400 });
  if (!(await db.chatConversation.findUnique({ where: { id }, select: { id: true } }))) return Response.json({}, { status: 404 });
  const [, m] = await db.$transaction([
    db.chatConversation.update({ where: { id }, data: { lastMessageAt: new Date(), adminUnread: 0 } }),
    db.chatMessage.create({ data: { conversationId: id, body, fromAdmin: true, adminName: me.name } }),
  ]);
  return Response.json({ message: { id: m.id, mine: true, body: m.body, at: m.createdAt.toISOString() } });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!(await getAdmin())) return denied();
  if (!sameOrigin(req)) return Response.json({}, { status: 403 });
  await db.chatConversation.deleteMany({ where: { id: (await params).id } });
  return Response.json({ ok: true });
}
