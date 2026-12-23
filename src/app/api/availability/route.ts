import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getAvailability, serviceDuration } from "@/lib/booking";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/auth";
import { isValidDateString } from "@/lib/time";

export async function GET(req: NextRequest) {
  if (!rateLimit(`avail:${await clientIp()}`, 120, 60_000)) {
    return Response.json({ error: "rateLimited" }, { status: 429 });
  }
  const sp = req.nextUrl.searchParams;
  const date = sp.get("date");
  const serviceId = Number(sp.get("service"));
  const loc = sp.get("location");
  if (!isValidDateString(date) || !Number.isInteger(serviceId) || !["SPA", "HOME", "HOTEL"].includes(loc ?? "")) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const service = await db.service.findFirst({ where: { id: serviceId, active: true }, select: { durationMinutes: true } });
  if (!service) return Response.json({ error: "serviceUnavailable" }, { status: 404 });

  const duration = await serviceDuration(service.durationMinutes);
  const result = await getAvailability(date, duration, loc as "SPA" | "HOME" | "HOTEL");
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
