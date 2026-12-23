import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { isLocale } from "@/i18n/config";
import { clientIp } from "@/lib/auth";
import { afterParam, CHAT_COOKIE, CHAT_MAX, chatHash, chatMessages, readJson, sameOrigin } from "@/lib/chat";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";

const noStore = { "Cache-Control": "no-store" };

async function current() {
  const token = (await cookies()).get(CHAT_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  return db.chatConversation.findUnique({ where: { tokenHash: chatHash(token) } });
}

export async function GET(req: Request) {
  const conv = await current();
  return Response.json({ messages: conv ? await chatMessages(conv.id, afterParam(req), "client") : [] }, { headers: noStore });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "generic" }, { status: 403 });
  const ip = await clientIp();
  if (!rateLimit(`chat:${ip}`, 20, 60_000)) return Response.json({ error: "rateLimited" }, { status: 429 });
  const data = await readJson(req);
  const body = typeof data?.text === "string" ? data.text.trim() : "";
  if (!data || !body || body.length > CHAT_MAX) return Response.json({ error: "generic" }, { status: 400 });
  const rawPhone = typeof data.phone === "string" ? data.phone.trim() : "";
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) return Response.json({ error: "phone" }, { status: 400 });

  let conv = await current();
  if (!conv) {
    if (!rateLimit(`chatnew:${ip}`, 10, 60 * 60_000)) return Response.json({ error: "rateLimited" }, { status: 429 });
    const token = randomBytes(32).toString("base64url");
    conv = await db.chatConversation.create({ data: { tokenHash: chatHash(token), phone, language: isLocale(data.lang) ? data.lang : "en" } });
    (await cookies()).set(CHAT_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  }
  const [, m] = await db.$transaction([
    db.chatConversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date(), adminUnread: { increment: 1 }, ...(phone ? { phone } : {}) } }),
    db.chatMessage.create({ data: { conversationId: conv.id, body } }),
  ]);
  return Response.json({ message: { id: m.id, mine: true, body: m.body, at: m.createdAt.toISOString() } }, { headers: noStore });
}
