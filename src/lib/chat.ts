import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

export const CHAT_COOKIE = "keza_chat";
export const CHAT_MAX = 2000;
export const chatHash = (token: string) => createHash("sha256").update(token).digest("hex");

export type ChatItem = { id: number; mine: boolean; body: string; at: string };

/** Messages after an id, oldest first. Without an id, the latest 200. */
export async function chatMessages(conversationId: string, after: number, viewer: "client" | "admin"): Promise<ChatItem[]> {
  const rows = await db.chatMessage.findMany({ where: { conversationId, id: { gt: after } }, orderBy: { id: "desc" }, take: 200 });
  return rows.reverse().map((m) => ({ id: m.id, mine: m.fromAdmin === (viewer === "admin"), body: m.body, at: m.createdAt.toISOString() }));
}

/** Blocks other websites from posting with a visitor's cookies. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  try {
    return !!origin && new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 10_000) return null;
    const v = JSON.parse(text);
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

export const afterParam = (req: Request) => Math.max(0, Math.min(2_147_483_647, parseInt(new URL(req.url).searchParams.get("after") ?? "") || 0));
