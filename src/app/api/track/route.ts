import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { classifySource, cleanPath, deviceOf, isBot, SESSION_COOKIE_A, SESSION_MINUTES, VISITOR_COOKIE } from "@/lib/analytics";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/auth";
import { kigaliDateString, kigaliHour } from "@/lib/time";

const TYPES = new Set(["PAGEVIEW", "BOOKING_START", "BOOKING_SUBMIT", "WHATSAPP_CLICK"]);
const ID_RE = /^[A-Za-z0-9_-]{16,40}$/;
const newId = () => randomBytes(15).toString("base64url"); // 20 chars

export async function POST(req: Request) {
  const h = await headers();
  const ua = h.get("user-agent");
  // Bots and automated clients are ignored (204 = accepted, nothing stored)
  if (isBot(ua)) return new Response(null, { status: 204 });
  if (!rateLimit(`track:${await clientIp()}`, 120, 60_000)) return new Response(null, { status: 429 });

  // Only accept beacons from our own pages
  const origin = h.get("origin");
  const host = h.get("host");
  if (origin && host && new URL(origin).host !== host) return new Response(null, { status: 403 });

  let body: { type?: string; path?: string; referrer?: string; utm?: string; lang?: string };
  try {
    const text = await req.text();
    if (text.length > 2000) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const type = TYPES.has(body.type ?? "") ? body.type! : "PAGEVIEW";
  const path = cleanPath(String(body.path ?? "/"));
  if (path.startsWith("/admin") || path.startsWith("/api")) return new Response(null, { status: 204 });

  const jar = await cookies();
  const now = new Date();
  let visitorId = jar.get(VISITOR_COOKIE)?.value;
  if (!visitorId || !ID_RE.test(visitorId)) visitorId = newId();
  let sessionId = jar.get(SESSION_COOKIE_A)?.value;

  // Continue the session only if it exists and was active in the last 30 minutes
  let session = sessionId && ID_RE.test(sessionId) ? await db.visitorSession.findUnique({ where: { id: sessionId } }) : null;
  if (session && (session.visitorId !== visitorId || now.getTime() - session.lastSeenAt.getTime() > SESSION_MINUTES * 60_000)) {
    session = null;
  }

  if (!session) {
    if (type !== "PAGEVIEW") return new Response(null, { status: 204 });
    sessionId = newId();
    let referrerHost: string | null = null;
    try {
      referrerHost = body.referrer ? new URL(body.referrer).hostname.slice(0, 191) : null;
    } catch {
      referrerHost = null;
    }
    const ownHost = (host ?? "").split(":")[0];
    session = await db.visitorSession.create({
      data: {
        id: sessionId,
        visitorId,
        startedAt: now,
        lastSeenAt: now,
        kigaliDate: kigaliDateString(now),
        landingPath: path,
        referrerHost: referrerHost === ownHost ? null : referrerHost,
        source: classifySource(referrerHost, (body.utm ?? "").slice(0, 60) || null, ownHost),
        device: deviceOf(ua ?? ""),
        language: typeof body.lang === "string" ? body.lang.slice(0, 5) : null,
      },
    });
  }

  // A page reload within 10 seconds of the same page is not counted again
  let duplicate = false;
  if (type === "PAGEVIEW") {
    const last = await db.visitorEvent.findFirst({
      where: { sessionId: session.id, type: "PAGEVIEW" },
      orderBy: { occurredAt: "desc" },
      select: { path: true, occurredAt: true },
    });
    duplicate = !!last && last.path === path && now.getTime() - last.occurredAt.getTime() < 10_000;
  }

  if (!duplicate) {
    // Session row first, then its event: this order avoids deadlocks between simultaneous beacons
    await db.$transaction([
      db.visitorSession.update({
        where: { id: session.id },
        data: { lastSeenAt: now, ...(type === "PAGEVIEW" ? { pageViews: { increment: 1 } } : {}) },
      }),
      db.visitorEvent.create({
        data: {
          sessionId: session.id,
          visitorId,
          type,
          path,
          occurredAt: now,
          kigaliDate: kigaliDateString(now),
          kigaliHour: kigaliHour(now),
        },
      }),
    ]);
  }

  const secure = process.env.NODE_ENV === "production";
  jar.set(VISITOR_COOKIE, visitorId, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 60 * 60 * 24 * 365 });
  jar.set(SESSION_COOKIE_A, session.id, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: SESSION_MINUTES * 60 });
  return new Response(null, { status: 204 });
}
